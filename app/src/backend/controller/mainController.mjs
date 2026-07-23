import path from "node:path";
import { fileURLToPath } from "node:url";
import server from "../server.mjs";
import { getAuthenticatedUser } from "../utils/requestAuth.mjs";

const homePagePath = fileURLToPath(new URL("../../frontend/html/home.html", import.meta.url));
const loginPagePath = fileURLToPath(new URL("../../frontend/html/login.html", import.meta.url));

const sendHomeOrLogin = async (req, res) => {
  const user = await getAuthenticatedUser(req);

  if (!user) {
    res.redirect("/login.html");
    return;
  }

  res.sendFile(homePagePath);
};

const sendLoginOrHome = async (req, res) => {
  const user = await getAuthenticatedUser(req);

  if (user) {
    res.redirect("/home.html");
    return;
  }

  res.sendFile(loginPagePath);
};

server.get("/home.html", async (req, res) => {
  await sendHomeOrLogin(req, res);
});

server.get("/login.html", async (req, res) => {
  await sendLoginOrHome(req, res);
});

server.get("/", async (req, res) => {
  const user = await getAuthenticatedUser(req);

  if (user) {
    res.redirect("/home.html");
    return;
  }

  res.redirect("/login.html");
});

server.get("/{*path}", async (req, res, next) => {
  if (req.path?.startsWith("/api/")) {
    next();
    return;
  }

  await sendHomeOrLogin(req, res);
});

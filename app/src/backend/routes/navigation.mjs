import path from "node:path";
import server from "../server.mjs";
import { getMiddleware } from "../middleware/middlewareSetup.mjs";

const homePagePath = path.join(process.cwd(), "src", "frontend", "html", "home.html");
const loginPagePath = path.join(process.cwd(), "src", "frontend", "html", "login.html");
const { checkPageAuth, getCurrentUser, setNoStoreHeaders } = getMiddleware();

server.get("/login.html", async (req, res) => {
  const user = await getCurrentUser(req, res);

  if (user) {
    res.redirect("/home.html");
    return;
  }

  setNoStoreHeaders(res);
  res.sendFile(loginPagePath);
});

server.get("/home.html", checkPageAuth, (req, res) => {
  setNoStoreHeaders(res);
  res.sendFile(homePagePath);
});

server.get("/", async (req, res) => {
  const user = await getCurrentUser(req, res);

  if (!user) {
    res.redirect("/login.html");
    return;
  }

  res.redirect("/home.html");
});

server.get("/{*path}", checkPageAuth, (req, res) => {
  res.redirect("/home.html");
});

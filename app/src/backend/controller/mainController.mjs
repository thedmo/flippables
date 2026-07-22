import path from "node:path";
import server from "../server.mjs";

const homePagePath = path.join(process.cwd(), "src", "frontend", "html", "home.html");
const loginPagePath = path.join(process.cwd(), "src", "frontend", "html", "login.html");

// Todo check auth state (server token)

server.get("/home.html", (req, res) => {
  res.sendFile(homePagePath);
});

server.get("/", async (req, res) => {
  res.redirect("/home.html");
});

server.get("/{*path}", (req, res) => {
  res.redirect("/home.html");
});

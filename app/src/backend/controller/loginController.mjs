import path from "node:path";
import server from "../server.mjs";
const loginPagePath = path.join(process.cwd(), "src", "frontend", "html", "login.html");

// Todo: proper login flow
server.get("/login.html", async (req, res) => {
  res.redirect("/home.html");
});

server.post("/api/login", async (req, res) => {
  res.redirect("/home.html");
});

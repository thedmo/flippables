import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import server from "../server.mjs";
import { authenticatePassword } from "../utils/authUtils.mjs";
import { clearAuthCookie, getAuthenticatedUser, setAuthCookie, signOutCurrentUser } from "../utils/requestAuth.mjs";
import * as userStorageService from "../persistence/userStorageService.mjs";

const loginPagePath = fileURLToPath(new URL("../../frontend/html/login.html", import.meta.url));

server.post("/api/login", async (req, res) => {
  try {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!username || !password) {
      res.status(400).json({ message: "username and password are required" });
      return;
    }

    const user = await userStorageService.findUserByUsername(username);

    if (!user || !(await authenticatePassword(password, user.password))) {
      res.status(401).json({ message: "invalid username or password" });
      return;
    }

    const sessionToken = randomUUID();
    await userStorageService.setUserRefreshToken(user.id, sessionToken);
    setAuthCookie(res, sessionToken);

    res.status(200).json({
      user: userStorageService.toSafeUser(user),
      mustChangePassword: Boolean(user.mustChangePassword),
    });
  } catch (error) {
    res.status(500).json({ message: `could not log in: ${error}` });
  }
});

server.post("/api/logout", async (req, res) => {
  try {
    const didSignOut = await signOutCurrentUser(req);
    clearAuthCookie(res);
    res.status(200).json({ loggedOut: didSignOut });
  } catch {
    clearAuthCookie(res);
    res.status(200).json({ loggedOut: false });
  }
});

server.get("/api/auth-status", async (req, res) => {
  const user = await getAuthenticatedUser(req);

  if (!user) {
    res.status(200).json({ authenticated: false });
    return;
  }

  res.status(200).json({
    authenticated: true,
    user: userStorageService.toSafeUser(user),
    mustChangePassword: Boolean(user.mustChangePassword),
  });
});

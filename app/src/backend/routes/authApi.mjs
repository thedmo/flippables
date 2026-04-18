import server from "../server.mjs";
import { getMiddleware } from "../middleware/middlewareSetup.mjs";
import * as userStorageService from "../persistence/userStorageService.mjs";
import { getJwtConfig } from "../utils/envUtils.mjs";
import { generateAccessToken, generateRefreshToken } from "../utils/tokenUtils.mjs";
import { hashPassword, verifyPassword } from "../utils/authUtils.mjs";

const { getCurrentUser, checkApiAuth, setNoStoreHeaders, setAuthCookies, clearAuthCookies, cookieNames } =
  getMiddleware();

server.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body ?? {};
    const user = await userStorageService.findUserByUsername(username);

    if (!user || !user.password || !(await verifyPassword(password, user.password))) {
      setNoStoreHeaders(res);
      res.status(401).json({ message: "authentication failed" });
      return;
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    const hashedRefreshToken = await hashPassword(refreshToken);

    const refreshedUser = await userStorageService.refresh({ id: user.id, refreshToken: hashedRefreshToken });
    if (!refreshedUser) {
      throw new Error("could not persist refresh token");
    }

    setAuthCookies(res, { accessToken, refreshToken }, getJwtConfig(), cookieNames);
    setNoStoreHeaders(res);

    res.redirect("/home.html");
  } catch {
    setNoStoreHeaders(res);
    res.status(401).json({ message: "authentication failed" });
  }
});

server.post("/api/logout", async (req, res) => {
  try {
    const user = await getCurrentUser(req, res);
    if (user?.id) {
      await userStorageService.refresh({ id: user.id, refreshToken: "" });
    }
  } catch {
    // Logout should still clear browser state even if storage cleanup fails.
  }

  clearAuthCookies(res, cookieNames);
  setNoStoreHeaders(res);
  res.status(204).send();
});

server.get("/api/auth-status", checkApiAuth, async (req, res) => {
  const user = req.currentUser ?? (await getCurrentUser(req, res));

  if (!user) {
    setNoStoreHeaders(res);
    res.status(401).json({ message: "authentication failed" });
    return;
  }

  setNoStoreHeaders(res);
  res.status(200).json({
    authenticated: true,
    id: user.id,
    username: user.username,
    role: user.role,
  });
});

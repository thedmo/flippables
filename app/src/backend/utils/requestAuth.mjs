import { clearUserRefreshToken, findUserBySessionToken } from "../persistence/userStorageService.mjs";

const authCookieName = "flippables_auth";

export const getAuthTokenFromRequest = (req) => {
  const cookieHeader = req?.headers?.cookie;

  if (typeof cookieHeader !== "string" || !cookieHeader.trim()) {
    return "";
  }

  const cookies = cookieHeader.split(";").map((cookie) => cookie.trim());
  const authCookie = cookies.find((cookie) => cookie.startsWith(`${authCookieName}=`));

  if (!authCookie) {
    return "";
  }

  return decodeURIComponent(authCookie.slice(authCookieName.length + 1));
};

export const setAuthCookie = (res, token) => {
  res.cookie(authCookieName, encodeURIComponent(token), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(authCookieName, { path: "/" });
};

export const getAuthenticatedUser = async (req) => {
  const token = getAuthTokenFromRequest(req);

  if (!token) {
    return null;
  }

  return findUserBySessionToken(token);
};

export const requireAuthenticatedUser = async (req, res, { requireAdmin = false, allowPasswordReset = false } = {}) => {
  const user = await getAuthenticatedUser(req);

  if (!user) {
    res.status(401).json({ message: "authentication required" });
    return null;
  }

  if (user.mustChangePassword && !allowPasswordReset) {
    res.status(403).json({ message: "password change required" });
    return null;
  }

  if (requireAdmin && user.role !== "admin") {
    res.status(403).json({ message: "admin privileges required" });
    return null;
  }

  return user;
};

export const signOutCurrentUser = async (req) => {
  const user = await getAuthenticatedUser(req);

  if (!user) {
    return false;
  }

  await clearUserRefreshToken(user.id);
  return true;
};
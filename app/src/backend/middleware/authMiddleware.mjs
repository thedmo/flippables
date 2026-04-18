import * as userStorageService from "../persistence/userStorageService.mjs";
import { generateAccessToken, verifyAccessToken, verifyRefreshToken } from "../utils/tokenUtils.mjs";
import { getJwtConfig } from "../utils/envUtils.mjs";
import { verifyPassword, isAdminOrManager } from "../utils/authUtils.mjs";
import { getAuthCookieOptions } from "../utils/authCookieUtils.mjs";
import { setNoStoreHeaders } from "../utils/httpResponseUtils.mjs";
import { getTokenFromRequest } from "../utils/requestAuthUtils.mjs";

export const createAuthMiddleware = ({ cookieNames }) => {
  const getCurrentUser = async (req, res) => {
    const accessToken = getTokenFromRequest(req, cookieNames.access);

    if (accessToken) {
      try {
        const payload = verifyAccessToken(accessToken);

        if (typeof payload?.sub === "string") {
          const user = await userStorageService.getUserById(payload.sub);
          if (user) {
            return user;
          }
        }
      } catch {
        // fall through to refresh-token recovery
      }
    }

    const refreshToken = getTokenFromRequest(req, cookieNames.refresh);
    if (!refreshToken) return null;

    try {
      const payload = verifyRefreshToken(refreshToken);

      if (typeof payload?.sub !== "string") {
        return null;
      }

      const user = await userStorageService.getUserById(payload.sub);
      if (!user?.refreshToken) {
        return null;
      }

      const refreshTokenMatches = await verifyPassword(refreshToken, user.refreshToken);
      if (!refreshTokenMatches) {
        return null;
      }

      if (res) {
        const renewedAccessToken = generateAccessToken(user);
        res.cookie(cookieNames.access, renewedAccessToken, getAuthCookieOptions(getJwtConfig().accessToken.expiresIn));
      }

      return user;
    } catch {
      return null;
    }
  };

  const checkApiAuth = async (req, res, next) => {
    const user = await getCurrentUser(req, res);

    if (!user) {
      setNoStoreHeaders(res);
      res.status(401).json({ message: "authentication failed" });
      return;
    }

    req.currentUser = user;
    next();
  };

  const checkPageAuth = async (req, res, next) => {
    const user = await getCurrentUser(req, res);

    if (!user) {
      res.redirect("/login.html");
      return;
    }

    req.currentUser = user;
    next();
  };

  const ensureAdminOrManager = async (req, res) => {
    const actor = req.currentUser ?? (await getCurrentUser(req, res));

    if (!isAdminOrManager(actor)) {
      setNoStoreHeaders(res);
      res.status(403).json({ message: "forbidden" });
      return null;
    }

    req.currentUser = actor;
    return actor;
  };

  return {
    getCurrentUser,
    checkApiAuth,
    checkPageAuth,
    ensureAdminOrManager,
  };
};

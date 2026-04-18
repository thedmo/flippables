import { clearAuthCookies, setAuthCookies } from "../utils/authCookieUtils.mjs";
import { canChangePassword, isAdmin, isManager } from "../utils/authUtils.mjs";
import { setNoStoreHeaders } from "../utils/httpResponseUtils.mjs";
import { createAuthMiddleware } from "./authMiddleware.mjs";

const cookieNames = {
  access: "accessToken",
  refresh: "refreshToken",
};

let _sharedDependencies = null;

export const setupMiddleware = () => {
  if (_sharedDependencies) return _sharedDependencies;

  const { getCurrentUser, checkApiAuth, checkPageAuth, ensureAdminOrManager } = createAuthMiddleware({
    cookieNames,
  });

  _sharedDependencies = {
    getCurrentUser,
    checkApiAuth,
    checkPageAuth,
    ensureAdminOrManager,
    setNoStoreHeaders,
    setAuthCookies,
    clearAuthCookies,
    cookieNames,
    isManager,
    canChangePassword,
    isAdmin,
  };

  return _sharedDependencies;
};

export const getMiddleware = () => {
  if (!_sharedDependencies) {
    throw new Error("Middleware not initialized. Call setupMiddleware() first.");
  }
  return _sharedDependencies;
};

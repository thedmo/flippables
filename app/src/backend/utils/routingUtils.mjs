export const parseDurationToMilliseconds = (duration) => {
  const durationMatch = /^([0-9]+)(ms|s|m|h|d)$/i.exec(String(duration || "").trim());

  if (!durationMatch) {
    return null;
  }

  const amount = Number(durationMatch[1]);
  const unit = durationMatch[2].toLowerCase();

  switch (unit) {
    case "ms":
      return amount;
    case "s":
      return amount * 1000;
    case "m":
      return amount * 60 * 1000;
    case "h":
      return amount * 60 * 60 * 1000;
    case "d":
      return amount * 24 * 60 * 60 * 1000;
    default:
      return null;
  }
};

export const getAuthCookieOptions = (expiresIn) => {
  const maxAge = parseDurationToMilliseconds(expiresIn);

  return {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    ...(maxAge ? { maxAge } : {}),
  };
};

export const setAuthCookies = (res, { accessToken, refreshToken }, jwtConfig, cookieNames) => {
  res.cookie(cookieNames.access, accessToken, getAuthCookieOptions(jwtConfig.accessToken.expiresIn));
  res.cookie(cookieNames.refresh, refreshToken, getAuthCookieOptions(jwtConfig.refreshToken.expiresIn));
};

export const clearAuthCookies = (res, cookieNames) => {
  const clearOptions = { path: "/" };
  res.clearCookie(cookieNames.access, clearOptions);
  res.clearCookie(cookieNames.refresh, clearOptions);
};

export const getTokenFromRequest = (req, cookieName) => {
  const cookieHeader = req.headers?.cookie;

  if (typeof cookieHeader === "string" && cookieHeader.trim()) {
    const cookieEntry = cookieHeader
      .split(";")
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith(`${cookieName}=`));

    if (cookieEntry) {
      return decodeURIComponent(cookieEntry.slice(cookieName.length + 1));
    }
  }

  const authorizationHeader = req.headers?.authorization;
  if (typeof authorizationHeader === "string" && authorizationHeader.startsWith("Bearer ")) {
    return authorizationHeader.slice(7).trim();
  }

  return null;
};

export const setNoStoreHeaders = (res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
};

export const isAdmin = (user) => user?.role === "admin";

export const isManager = (user) => user?.role === "manager";

export const isAdminOrManager = (user) => isAdmin(user) || isManager(user);

export const canManagerManageTarget = (actor, target) => {
  if (!isManager(actor) || !target) return false;

  if (actor.id === target.id) {
    return true;
  }

  return target.role === "user";
};

export const canChangePassword = (actor, target) => {
  if (!actor || !target) return false;
  if (isAdmin(actor)) return true;
  if (actor.id === target.id) return true;
  return canManagerManageTarget(actor, target);
};

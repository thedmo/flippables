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

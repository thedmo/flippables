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

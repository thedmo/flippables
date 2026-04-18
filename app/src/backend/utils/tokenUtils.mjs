import jwt from "jsonwebtoken";
import { getJwtConfig } from "./envUtils.mjs";

const getTokenSettings = () => getJwtConfig();

export const generateAccessToken = (user) => {
  const config = getTokenSettings();
  return jwt.sign({ sub: user?.id ?? user?._id }, config.accessToken.secret, {
    expiresIn: config.accessToken.expiresIn,
    algorithm: "HS256", // See algorithm section below for RS256 upgrade
  });
};

export const generateRefreshToken = (user) => {
  const config = getTokenSettings();
  return jwt.sign({ sub: user?.id ?? user?._id }, config.refreshToken.secret, {
    expiresIn: config.refreshToken.expiresIn,
    algorithm: "HS256",
  });
};

export const verifyAccessToken = (token) => {
  const config = getTokenSettings();
  return jwt.verify(token, config.accessToken.secret, {
    algorithms: ["HS256"], // ALWAYS whitelist algorithms
  });
};

export const verifyRefreshToken = (token) => {
  const config = getTokenSettings();
  return jwt.verify(token, config.refreshToken.secret, {
    algorithms: ["HS256"],
  });
};

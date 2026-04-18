import path from "node:path";
import { pathToFileURL } from "node:url";

const resolveSecret = (environment, variableName) => {
  const secret = environment?.[variableName]?.trim?.();

  if (!secret || secret.length < 32) {
    throw new Error(`${variableName} must be at least 32 characters`);
  }

  return secret;
};

export const getEnvValue = (environment, variableName, fallback = "") => {
  const value = environment?.[variableName];
  return typeof value === "string" && value.length ? value : fallback;
};

export const getAdminCredentials = (environment = process.env) => {
  return {
    username: getEnvValue(environment, "ADMIN_USER", "").trim(),
    password: getEnvValue(environment, "ADMIN_PASSWORD", ""),
  };
};

export const getJwtConfig = (environment = process.env) => {
  return {
    accessToken: {
      secret: resolveSecret(environment, "JWT_ACCESS_SECRET"),
      expiresIn: getEnvValue(environment, "ACCESS_TOKEN_EXPIRY", "15m"),
    },
    refreshToken: {
      secret: resolveSecret(environment, "JWT_REFRESH_SECRET"),
      expiresIn: getEnvValue(environment, "REFRESH_TOKEN_EXPIRY", "7d"),
    },
  };
};

export const getPort = (environment = process.env) => {
  return getEnvValue(environment, "PORT_NUMBER", 3333);
};

const resolveAbsolutePath = (value, fallbackPath) => {
  const normalized = typeof value === "string" ? value.trim() : "";
  return normalized ? path.resolve(normalized) : fallbackPath;
};

const toDirectoryUrl = (directoryPath) => {
  const normalizedDirectoryPath = directoryPath.endsWith(path.sep) ? directoryPath : `${directoryPath}${path.sep}`;

  return pathToFileURL(normalizedDirectoryPath);
};

export const getStoragePaths = (environment = process.env) => {
  const dataDirectoryPath = resolveAbsolutePath(
    getEnvValue(environment, "DATA_DIR", ""),
    path.resolve(process.cwd(), "data"),
  );

  const usersFilePath = resolveAbsolutePath(
    getEnvValue(environment, "USERS_FILE", ""),
    path.join(dataDirectoryPath, "users.json"),
  );

  const itemsFilePath = resolveAbsolutePath(
    getEnvValue(environment, "ARTICLES_FILE", ""),
    path.join(dataDirectoryPath, "articles.json"),
  );

  const imagesDirectoryPath = resolveAbsolutePath(
    getEnvValue(environment, "IMAGES_DIR", ""),
    path.join(dataDirectoryPath, "images"),
  );

  return {
    dataDirectoryPath,
    usersFilePath,
    itemsFilePath,
    imagesDirectoryPath,
  };
};

export const getStorageFileUrls = (environment = process.env) => {
  const { dataDirectoryPath, usersFilePath, itemsFilePath, imagesDirectoryPath } = getStoragePaths(environment);

  return {
    dataDirectoryUrl: toDirectoryUrl(dataDirectoryPath),
    usersFileUrl: pathToFileURL(usersFilePath),
    itemsUrl: pathToFileURL(itemsFilePath),
    imagesUrl: toDirectoryUrl(imagesDirectoryPath),
  };
};

import { randomUUID } from "node:crypto";
import { hashPassword, isPasswordHash } from "../utils/authUtils.mjs";
import { getAdminCredentials, getStorageFileUrls } from "../utils/envUtils.mjs";
import { ensureJsonArrayFile, readJsonArrayFile, writeJsonFile } from "../utils/persistenceUtils.mjs";

const defaultStorageUrls = getStorageFileUrls(process.env);

export const dataDirectoryUrl = defaultStorageUrls.dataDirectoryUrl;
export const usersFileUrl = defaultStorageUrls.usersFileUrl;
export const allowedRoles = new Set(["admin", "manager", "user"]);

let activeDataDirectoryUrl = dataDirectoryUrl;
let activeUsersFileUrl = usersFileUrl;
let activeAllowedRoles = allowedRoles;

export const configureUserStorage = (options = {}) => {
  activeDataDirectoryUrl = options.dataDirectoryUrl ?? activeDataDirectoryUrl;
  activeUsersFileUrl = options.usersFileUrl ?? activeUsersFileUrl;
  activeAllowedRoles = options.allowedRoles ?? activeAllowedRoles;
};

export const resetUserStorageConfiguration = () => {
  activeDataDirectoryUrl = dataDirectoryUrl;
  activeUsersFileUrl = usersFileUrl;
  activeAllowedRoles = allowedRoles;
};

const bcryptHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const isBcryptHash = (value) => typeof value === "string" && bcryptHashPattern.test(value);

export const sanitizeRole = (role) => {
  const normalizedRole = typeof role === "string" ? role.trim().toLowerCase() : "";
  return activeAllowedRoles.has(normalizedRole) ? normalizedRole : "user";
};

export const toSafeUser = (user) => {
  if (!user) return null;

  return {
    id: user.id,
    username: user.username,
    role: user.role,
  };
};

export const normalizeUserRecord = (user) => {
  const normalizedUser = {
    id: typeof user?.id === "string" && user.id.trim() ? user.id : randomUUID(),
    username: typeof user?.username === "string" ? user.username.trim() : "",
    password: typeof user?.password === "string" ? user.password : "",
    role: sanitizeRole(user?.role),
    refreshToken: typeof user?.refreshToken === "string" ? user.refreshToken : "",
  };

  if (typeof user?.mustChangePassword === "boolean") {
    normalizedUser.mustChangePassword = user.mustChangePassword;
  }

  return normalizedUser;
};

export const getAllUsers = async () => {
  return readJsonArrayFile(activeUsersFileUrl, { contextLabel: "users" });
};

export const findUserByUsername = async (username) => {
  if (!username) return null;

  const users = await getAllUsers();
  return users.find((user) => user?.username?.toLowerCase?.() === username.toLowerCase()) || null;
};

export const getUserById = async (userId) => {
  if (!userId) return null;

  const users = await getAllUsers();
  return users.find((user) => user?.id === userId) || null;
};

export const listUsersSafe = async () => {
  const users = await getAllUsers();
  return users.map((user) => toSafeUser(user));
};

export const saveAllUsers = async (users) => {
  if (!Array.isArray(users)) {
    throw new Error("users must be an array");
  }

  await writeJsonFile(activeUsersFileUrl, users, { trailingNewline: true });
};

export const migratePlaintextPasswords = async () => {
  const users = await getAllUsers();
  let changed = false;

  for (const user of users) {
    if (typeof user?.password !== "string" || !user.password || isPasswordHash(user.password)) {
      continue;
    }

    user.password = await hashPassword(user.password);
    changed = true;
  }

  if (changed) {
    await saveAllUsers(users);
  }

  return changed;
};

export const normalizeUsers = async () => {
  const users = await getAllUsers();
  let changed = false;

  const normalizedUsers = users.map((user) => {
    const normalizedUser = normalizeUserRecord(user);

    if (
      normalizedUser.id !== user?.id ||
      normalizedUser.username !== user?.username ||
      normalizedUser.password !== user?.password ||
      normalizedUser.role !== user?.role ||
      normalizedUser.refreshToken !== user?.refreshToken
    ) {
      changed = true;
    }

    return normalizedUser;
  });

  if (changed) {
    await saveAllUsers(normalizedUsers);
  }

  return changed;
};

export const ensureAdminFromEnvironment = async (environment = process.env) => {
  const credentials = getAdminCredentials(environment);
  const adminUsername = credentials.username;
  const adminPassword = credentials.password;

  if (!adminUsername || !adminPassword) {
    return false;
  }

  const users = await getAllUsers();
  const alreadyExists = users.some((user) => user?.username?.toLowerCase() === adminUsername.toLowerCase());

  if (alreadyExists) {
    return false;
  }

  users.push({
    id: randomUUID(),
    username: adminUsername,
    password: await hashPassword(adminPassword),
    role: "admin",
    refreshToken: "",
    mustChangePassword: false,
  });

  await saveAllUsers(users);
  return true;
};

export const createUser = async ({ username, password, role }) => {
  const normalizedUsername = typeof username === "string" ? username.trim() : "";
  const normalizedRole = sanitizeRole(role);

  if (!normalizedUsername) {
    throw new Error("username is required");
  }

  if (typeof password !== "string" || !password.trim()) {
    throw new Error("password is required");
  }

  const users = await getAllUsers();
  const existingUser = users.find((user) => user?.username?.toLowerCase() === normalizedUsername.toLowerCase());

  if (existingUser) {
    throw new Error("user already exists");
  }

  const userRecord = {
    id: randomUUID(),
    username: normalizedUsername,
    password: await hashPassword(password),
    role: normalizedRole,
    refreshToken: "",
  };

  users.push(userRecord);
  await saveAllUsers(users);

  return toSafeUser(userRecord);
};

export const refresh = async (user) => {
  return setUserRefreshToken(user?.id, user?.refreshToken);
};

export const findUserBySessionToken = async (sessionToken) => {
  if (!sessionToken) {
    return null;
  }

  const users = await getAllUsers();
  return users.find((candidate) => candidate?.refreshToken === sessionToken) || null;
};

export const setUserRefreshToken = async (userId, refreshToken) => {
  if (!userId) {
    return null;
  }

  const users = await getAllUsers();
  const userIndex = users.findIndex((candidate) => candidate?.id === userId);

  if (userIndex < 0) {
    return null;
  }

  users[userIndex].refreshToken = typeof refreshToken === "string" ? refreshToken : "";
  await saveAllUsers(users);

  return toSafeUser(users[userIndex]);
};

export const clearUserRefreshToken = async (userId) => {
  return setUserRefreshToken(userId, "");
};

export const ensureAtLeastOneAdmin = async () => {
  const users = await getAllUsers();

  if (users.some((user) => user?.role === "admin")) {
    return false;
  }

  if (!users.length) {
    return false;
  }

  users[0].role = "admin";
  await saveAllUsers(users);
  return true;
};

export const updateUserRole = async (userId, role) => {
  const normalizedRole = sanitizeRole(role);
  const users = await getAllUsers();
  const userIndex = users.findIndex((user) => user?.id === userId);

  if (userIndex < 0) {
    return null;
  }

  users[userIndex].role = normalizedRole;
  await saveAllUsers(users);

  return toSafeUser(users[userIndex]);
};

export const setUserPassword = async (userId, password) => {
  if (typeof password !== "string" || !password.trim()) {
    throw new Error("password is required");
  }

  const users = await getAllUsers();
  const userIndex = users.findIndex((user) => user?.id === userId);

  if (userIndex < 0) {
    return null;
  }

  users[userIndex].password = await hashPassword(password);
  users[userIndex].mustChangePassword = false;
  await saveAllUsers(users);

  return toSafeUser(users[userIndex]);
};

export const deleteUserById = async (userId) => {
  if (!userId) {
    return false;
  }

  const users = await getAllUsers();
  const remainingUsers = users.filter((user) => user?.id !== userId);

  if (remainingUsers.length === users.length) {
    return false;
  }

  await saveAllUsers(remainingUsers);
  return true;
};

export const countAdmins = async () => {
  const users = await getAllUsers();
  return users.filter((user) => user?.role === "admin").length;
};

export const ensureCreated = async () => {
  await ensureJsonArrayFile(activeUsersFileUrl, { directoryUrl: activeDataDirectoryUrl });
};

const initializeDefaults = async () => {
  await ensureCreated();
  await migratePlaintextPasswords();
  await ensureAdminFromEnvironment();
  await normalizeUsers();
  await ensureAtLeastOneAdmin();
};

await initializeDefaults();

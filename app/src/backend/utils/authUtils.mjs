import bcrypt from "bcrypt";

const defaultSaltRounds = 10;
const bcryptHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export const isPasswordHash = (value) => typeof value === "string" && bcryptHashPattern.test(value);

export const hashPassword = async (password) => {
  if (typeof password !== "string" || !password.trim()) {
    throw new Error("password is required");
  }

  return bcrypt.hash(password, defaultSaltRounds);
};

export const verifyPassword = async (password, passwordHash) => {
  if (typeof password !== "string" || !password.trim() || !isPasswordHash(passwordHash)) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
};

export const authenticatePassword = async (password, passwordHash) => {
  return verifyPassword(password, passwordHash);
};
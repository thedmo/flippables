import { hash, compare } from "bcrypt";

const saltRounds = 12;

export const hashPassword = async (password) => {
  return hash(password, saltRounds);
};

export const verifyPassword = async (passwordAttempt, storedHash) => {
  return compare(passwordAttempt, storedHash);
};

export const authenticatePassword = async (passwordAttempt, storedHash) => {
  if (!passwordAttempt || !storedHash) {
    return false;
  }

  return verifyPassword(passwordAttempt, storedHash);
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

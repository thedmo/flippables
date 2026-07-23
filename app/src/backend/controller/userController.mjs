import server from "../server.mjs";
import * as userStorageService from "../persistence/userStorageService.mjs";
import { requireAuthenticatedUser } from "../utils/requestAuth.mjs";

const normalizeUsername = (username) => (typeof username === "string" ? username.trim() : "");
const normalizePassword = (password) => (typeof password === "string" ? password : "");

server.get("/api/users", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res, { requireAdmin: true });

  if (!user) {
    return;
  }

  const users = await userStorageService.listUsersSafe();
  res.json(users);
});

server.post("/api/users", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res, { requireAdmin: true });

  if (!user) {
    return;
  }

  try {
    const createdUser = await userStorageService.createUser({
      username: normalizeUsername(req.body?.username),
      password: normalizePassword(req.body?.password),
      role: typeof req.body?.role === "string" ? req.body.role : "user",
    });

    res.status(201).json(createdUser);
  } catch (error) {
    const message = error instanceof Error ? error.message : "could not create user";
    res.status(400).json({ message });
  }
});

server.patch("/api/users/:id/password", async (req, res) => {
  const currentUser = await requireAuthenticatedUser(req, res, { allowPasswordReset: true });

  if (!currentUser) {
    return;
  }

  const targetUserId = req.params?.id;
  const newPassword = normalizePassword(req.body?.newPassword ?? req.body?.password);

  if (!targetUserId) {
    res.status(400).json({ message: "user id is required" });
    return;
  }

  if (!newPassword.trim()) {
    res.status(400).json({ message: "password is required" });
    return;
  }

  if (currentUser.role !== "admin" && currentUser.id !== targetUserId) {
    res.status(403).json({ message: "admin privileges required" });
    return;
  }

  const updatedUser = await userStorageService.setUserPassword(targetUserId, newPassword);

  if (!updatedUser) {
    res.status(404).json({ message: "user not found" });
    return;
  }

  res.json(updatedUser);
});

server.patch("/api/users/:id/role", async (req, res) => {
  const currentUser = await requireAuthenticatedUser(req, res, { requireAdmin: true });

  if (!currentUser) {
    return;
  }

  const targetUserId = req.params?.id;
  const nextRole = typeof req.body?.role === "string" ? req.body.role : "";

  if (!targetUserId) {
    res.status(400).json({ message: "user id is required" });
    return;
  }

  const targetUser = await userStorageService.getUserById(targetUserId);

  if (!targetUser) {
    res.status(404).json({ message: "user not found" });
    return;
  }

  if (targetUser.role === "admin" && nextRole !== "admin") {
    const adminCount = await userStorageService.countAdmins();

    if (adminCount <= 1) {
      res.status(409).json({ message: "cannot remove the last admin" });
      return;
    }
  }

  const updatedUser = await userStorageService.updateUserRole(targetUserId, nextRole);
  res.json(updatedUser);
});

server.delete("/api/users/:id", async (req, res) => {
  const currentUser = await requireAuthenticatedUser(req, res, { requireAdmin: true });

  if (!currentUser) {
    return;
  }

  const targetUserId = req.params?.id;

  if (!targetUserId) {
    res.status(400).json({ message: "user id is required" });
    return;
  }

  if (currentUser.id === targetUserId) {
    res.status(403).json({ message: "admins cannot delete their own account" });
    return;
  }

  const targetUser = await userStorageService.getUserById(targetUserId);

  if (!targetUser) {
    res.status(404).json({ message: "user not found" });
    return;
  }

  if (targetUser.role === "admin") {
    const adminCount = await userStorageService.countAdmins();

    if (adminCount <= 1) {
      res.status(409).json({ message: "cannot delete the last admin" });
      return;
    }
  }

  const deleted = await userStorageService.deleteUserById(targetUserId);

  if (!deleted) {
    res.status(404).json({ message: "user not found" });
    return;
  }

  res.status(204).send();
});
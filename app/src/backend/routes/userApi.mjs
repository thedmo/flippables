import server from "../server.mjs";
import { getMiddleware } from "../middleware/middlewareSetup.mjs";
import * as userStorageService from "../persistence/userStorageService.mjs";

const { checkApiAuth, ensureAdminOrManager, getCurrentUser, setNoStoreHeaders, isAdmin, isManager, canChangePassword } =
  getMiddleware();

server.get("/api/users", checkApiAuth, async (req, res) => {
  try {
    if (!(await ensureAdminOrManager(req, res))) return;

    const users = await userStorageService.listUsersSafe();
    setNoStoreHeaders(res);
    res.status(200).json(users);
  } catch {
    setNoStoreHeaders(res);
    res.status(500).json({ message: "could not load users" });
  }
});

server.post("/api/users", checkApiAuth, async (req, res) => {
  try {
    const actor = await ensureAdminOrManager(req, res);
    if (!actor) return;

    const { username, password, role } = req.body ?? {};
    const requestedRole = typeof role === "string" ? role.trim().toLowerCase() : "user";

    if (isManager(actor) && requestedRole !== "user") {
      setNoStoreHeaders(res);
      res.status(403).json({ message: "managers can only create users" });
      return;
    }

    const createdUser = await userStorageService.createUser({
      username,
      password,
      role: requestedRole,
    });

    setNoStoreHeaders(res);
    res.status(201).json(createdUser);
  } catch (error) {
    setNoStoreHeaders(res);
    res.status(400).json({ message: error?.message || "could not create user" });
  }
});

server.patch("/api/users/:id", checkApiAuth, async (req, res) => {
  try {
    const actor = req.currentUser ?? (await getCurrentUser(req, res));

    if (!isAdmin(actor)) {
      setNoStoreHeaders(res);
      res.status(403).json({ message: "only admins can change roles" });
      return;
    }

    const targetUser = await userStorageService.getUserById(req.params?.id);
    if (!targetUser) {
      setNoStoreHeaders(res);
      res.status(404).json({ message: "user not found" });
      return;
    }

    const requestedRole = typeof req.body?.role === "string" ? req.body.role.trim().toLowerCase() : "";
    if (!requestedRole) {
      setNoStoreHeaders(res);
      res.status(400).json({ message: "role is required" });
      return;
    }

    if (targetUser.role === "admin" && requestedRole !== "admin" && targetUser.id !== actor.id) {
      setNoStoreHeaders(res);
      res.status(403).json({ message: "cannot change another admin role" });
      return;
    }

    if (targetUser.role === "admin" && requestedRole !== "admin" && targetUser.id === actor.id) {
      const adminCount = await userStorageService.countAdmins();
      if (adminCount <= 1) {
        setNoStoreHeaders(res);
        res.status(400).json({ message: "cannot remove last admin" });
        return;
      }
    }

    const updatedUser = await userStorageService.updateUserRole(targetUser.id, requestedRole);

    if (!updatedUser) {
      setNoStoreHeaders(res);
      res.status(404).json({ message: "user not found" });
      return;
    }

    setNoStoreHeaders(res);
    res.status(200).json(updatedUser);
  } catch (error) {
    setNoStoreHeaders(res);
    res.status(400).json({ message: error?.message || "could not update role" });
  }
});

server.patch("/api/users/:id/password", checkApiAuth, async (req, res) => {
  try {
    const actor = req.currentUser ?? (await getCurrentUser(req, res));
    const targetUser = await userStorageService.getUserById(req.params?.id);

    if (!targetUser) {
      setNoStoreHeaders(res);
      res.status(404).json({ message: "user not found" });
      return;
    }

    if (!canChangePassword(actor, targetUser)) {
      setNoStoreHeaders(res);
      res.status(403).json({ message: "forbidden" });
      return;
    }

    const password = req.body?.password;
    const updatedUser = await userStorageService.setUserPassword(targetUser.id, password);

    if (!updatedUser) {
      setNoStoreHeaders(res);
      res.status(404).json({ message: "user not found" });
      return;
    }

    setNoStoreHeaders(res);
    res.status(200).json(updatedUser);
  } catch (error) {
    setNoStoreHeaders(res);
    res.status(400).json({ message: error?.message || "could not update password" });
  }
});

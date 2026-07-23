import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as userStorageService from "../../app/src/backend/persistence/userStorageService.mjs";
import { verifyPassword, hashPassword } from "../../app/src/backend/utils/authUtils.mjs";

function createServiceForFile(filePath) {
  const usersFileUrl = pathToFileURL(filePath);
  const dataDirectoryUrl = pathToFileURL(`${path.dirname(filePath)}${path.sep}`);

  userStorageService.resetUserStorageConfiguration();
  userStorageService.configureUserStorage({ usersFileUrl, dataDirectoryUrl, environment: {} });
  return userStorageService;
}

describe("UserStorageService", () => {
  let tempDir;
  let usersFilePath;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "user-storage-tests-"));
    usersFilePath = path.join(tempDir, "users.json");
  });

  afterEach(async () => {
    userStorageService.resetUserStorageConfiguration();

    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  test("ensureCreated creates an empty users file when missing", async () => {
    const service = createServiceForFile(usersFilePath);

    await service.ensureCreated();
    const users = await service.getAllUsers();

    expect(users).toEqual([]);
  });

  test("findUserByUsername is case-insensitive", async () => {
    const service = createServiceForFile(usersFilePath);
    const passwordHash = await hashPassword("secret");
    await writeFile(
      usersFilePath,
      JSON.stringify([{ id: "u1", username: "Bob", password: passwordHash, role: "user" }]),
      "utf8",
    );

    await expect(service.findUserByUsername("bob")).resolves.toEqual({
      id: "u1",
      username: "Bob",
      password: passwordHash,
      role: "user",
    });
  });

  test("findUserByUsername returns null when user is unknown", async () => {
    const service = createServiceForFile(usersFilePath);
    const passwordHash = await hashPassword("secret");
    await writeFile(
      usersFilePath,
      JSON.stringify([{ id: "u1", username: "Bob", password: passwordHash, role: "user" }]),
      "utf8",
    );

    await expect(service.findUserByUsername("alice")).resolves.toBeNull();
  });

  test("migratePlaintextPasswords hashes existing plaintext entries", async () => {
    const service = createServiceForFile(usersFilePath);
    await writeFile(
      usersFilePath,
      JSON.stringify([{ id: "u1", username: "Bob", password: "secret", role: "user" }]),
      "utf8",
    );

    const didMigrate = await service.migratePlaintextPasswords();
    const users = await service.getAllUsers();

    expect(didMigrate).toBe(true);
    await expect(verifyPassword("secret", users[0].password)).resolves.toBe(true);
  });

  test("migratePlaintextPasswords does not rehash existing bcrypt passwords", async () => {
    const service = createServiceForFile(usersFilePath);
    const existingHash = await hashPassword("secret");

    await writeFile(
      usersFilePath,
      JSON.stringify([{ id: "u1", username: "Bob", password: existingHash, role: "user" }]),
      "utf8",
    );

    const didMigrate = await service.migratePlaintextPasswords();
    const users = await service.getAllUsers();

    expect(didMigrate).toBe(false);
    expect(users[0].password).toBe(existingHash);
    await expect(verifyPassword("secret", users[0].password)).resolves.toBe(true);
  });

  test("ensureAdminFromEnvironment adds configured admin user with hashed password", async () => {
    const service = createServiceForFile(usersFilePath);
    await service.ensureCreated();

    const didAdd = await service.ensureAdminFromEnvironment({
      ADMIN_USER: "admin",
      ADMIN_PASSWORD: "supersecret",
    });
    const users = await service.getAllUsers();

    expect(didAdd).toBe(true);
    expect(users).toHaveLength(1);
    expect(users[0].username).toBe("admin");
    expect(users[0].role).toBe("admin");
    expect(users[0].mustChangePassword).toBe(false);
    await expect(verifyPassword("supersecret", users[0].password)).resolves.toBe(true);
  });

  test("ensureAdminFromEnvironment is idempotent when admin already exists", async () => {
    const service = createServiceForFile(usersFilePath);
    await service.ensureCreated();

    await service.ensureAdminFromEnvironment({
      ADMIN_USER: "admin",
      ADMIN_PASSWORD: "supersecret",
    });

    const didAddAgain = await service.ensureAdminFromEnvironment({
      ADMIN_USER: "Admin",
      ADMIN_PASSWORD: "something-else",
    });
    const users = await service.getAllUsers();

    expect(didAddAgain).toBe(false);
    expect(users).toHaveLength(1);
    await expect(verifyPassword("supersecret", users[0].password)).resolves.toBe(true);
  });

  test("normalizeUsers defaults invalid or missing role to user", async () => {
    const service = createServiceForFile(usersFilePath);
    const passwordHash = await hashPassword("secret");
    await writeFile(
      usersFilePath,
      JSON.stringify([
        { id: "u1", username: "bob", password: passwordHash },
        { id: "u2", username: "alice", password: passwordHash, role: "superuser" },
      ]),
      "utf8",
    );

    await expect(service.normalizeUsers()).resolves.toBe(true);
    await expect(service.getAllUsers()).resolves.toEqual([
      { id: "u1", username: "bob", password: passwordHash, role: "user", refreshToken: "" },
      { id: "u2", username: "alice", password: passwordHash, role: "user", refreshToken: "" },
    ]);
  });

  test("createUser persists hashed password and role", async () => {
    const service = createServiceForFile(usersFilePath);
    await service.ensureCreated();

    const created = await service.createUser({ username: "jane", password: "pw123", role: "manager" });
    const persisted = await service.findUserByUsername("jane");

    expect(created.username).toBe("jane");
    expect(created.role).toBe("manager");
    expect(created.id).toBeTruthy();
    expect(persisted.role).toBe("manager");
    await expect(verifyPassword("pw123", persisted.password)).resolves.toBe(true);
  });

  test("countAdmins returns number of admin users", async () => {
    const service = createServiceForFile(usersFilePath);
    const passwordHash = await hashPassword("secret");
    await writeFile(
      usersFilePath,
      JSON.stringify([
        { id: "u1", username: "a", password: passwordHash, role: "admin" },
        { id: "u2", username: "b", password: passwordHash, role: "admin" },
        { id: "u3", username: "c", password: passwordHash, role: "manager" },
      ]),
      "utf8",
    );

    await expect(service.countAdmins()).resolves.toBe(2);
  });

  test("ensureAtLeastOneAdmin promotes first user when no admin exists", async () => {
    const service = createServiceForFile(usersFilePath);
    const passwordHash = await hashPassword("secret");
    await writeFile(
      usersFilePath,
      JSON.stringify([
        { id: "u1", username: "bob", password: passwordHash, role: "user" },
        { id: "u2", username: "alice", password: passwordHash, role: "manager" },
      ]),
      "utf8",
    );

    await expect(service.ensureAtLeastOneAdmin()).resolves.toBe(true);
    await expect(service.getAllUsers()).resolves.toEqual([
      { id: "u1", username: "bob", password: passwordHash, role: "admin" },
      { id: "u2", username: "alice", password: passwordHash, role: "manager" },
    ]);
  });

  test("ensureAtLeastOneAdmin does nothing when admin already exists", async () => {
    const service = createServiceForFile(usersFilePath);
    const passwordHash = await hashPassword("secret");
    await writeFile(
      usersFilePath,
      JSON.stringify([{ id: "u1", username: "bob", password: passwordHash, role: "admin" }]),
      "utf8",
    );

    await expect(service.ensureAtLeastOneAdmin()).resolves.toBe(false);
  });
});

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import server from "../../app/src/backend/server.mjs";
import "../../app/src/backend/controller/mainController.mjs";
import "../../app/src/backend/controller/loginController.mjs";
import "../../app/src/backend/controller/userController.mjs";
import * as userStorageService from "../../app/src/backend/persistence/userStorageService.mjs";
import * as itemsStoreService from "../../app/src/backend/persistence/itemsStoreService.mjs";
import { hashPassword } from "../../app/src/backend/utils/authUtils.mjs";

const createTempStorage = async () => {
  const tempDir = await mkdtemp(path.join(tmpdir(), "auth-route-tests-"));
  const usersFilePath = path.join(tempDir, "users.json");
  const itemsFilePath = path.join(tempDir, "articles.json");
  const imagesDir = path.join(tempDir, "images");

  userStorageService.resetUserStorageConfiguration();
  itemsStoreService.resetItemsStorageConfiguration();

  userStorageService.configureUserStorage({
    usersFileUrl: pathToFileURL(usersFilePath),
    dataDirectoryUrl: pathToFileURL(`${tempDir}${path.sep}`),
  });

  itemsStoreService.configureItemsStorage({
    itemsUrl: pathToFileURL(itemsFilePath),
    imagesUrl: pathToFileURL(`${imagesDir}${path.sep}`),
  });

  await userStorageService.ensureCreated();
  await itemsStoreService.ensureCreated();

  return { tempDir, usersFilePath };
};

const startServer = async () => {
  const listener = await new Promise((resolve) => {
    const started = server.listen(0, () => resolve(started));
  });

  const address = listener.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return { listener, baseUrl };
};

const requestJson = async (baseUrl, pathName, options = {}) => {
  const response = await fetch(`${baseUrl}${pathName}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  return { response, body };
};

describe("Backend auth routes", () => {
  let tempStorage;
  let serverHandle;
  let adminCookie;
  let baseUrl;

  beforeEach(async () => {
    tempStorage = await createTempStorage();
    serverHandle = await startServer();
    baseUrl = serverHandle.baseUrl;

    const adminPassword = await hashPassword("supersecret");
    const userPassword = await hashPassword("usersecret");

    await writeFile(
      tempStorage.usersFilePath,
      JSON.stringify([
        { id: "admin-1", username: "admin", password: adminPassword, role: "admin", refreshToken: "" },
        { id: "user-1", username: "alice", password: userPassword, role: "user", refreshToken: "" },
      ]),
      "utf8",
    );

    const loginResult = await requestJson(baseUrl, "/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username: "admin", password: "supersecret" }),
    });

    adminCookie = loginResult.response.headers.get("set-cookie");
  });

  afterEach(async () => {
    serverHandle?.listener?.close?.();
    userStorageService.resetUserStorageConfiguration();
    itemsStoreService.resetItemsStorageConfiguration();

    if (tempStorage?.tempDir) {
      await rm(tempStorage.tempDir, { recursive: true, force: true });
    }
  });

  test("login succeeds with valid credentials and exposes the user state", async () => {
    const result = await requestJson(baseUrl, "/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username: "alice", password: "usersecret" }),
    });

    expect(result.response.status).toBe(200);
    expect(result.body.user.username).toBe("alice");
    expect(result.body.mustChangePassword).toBe(false);
    expect(result.response.headers.get("set-cookie")).toContain("flippables_auth=");
  });

  test("login rejects invalid credentials", async () => {
    const result = await requestJson(baseUrl, "/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username: "alice", password: "wrong" }),
    });

    expect(result.response.status).toBe(401);
  });

  test("auth-status reports authenticated users", async () => {
    const result = await requestJson(baseUrl, "/api/auth-status", {
      headers: {
        cookie: adminCookie,
      },
    });

    expect(result.response.status).toBe(200);
    expect(result.body.authenticated).toBe(true);
    expect(result.body.user.username).toBe("admin");
  });

  test("logout clears the session state", async () => {
    const logoutResult = await requestJson(baseUrl, "/api/logout", {
      method: "POST",
      headers: {
        cookie: adminCookie,
      },
    });

    expect(logoutResult.response.status).toBe(200);
    expect(logoutResult.body.loggedOut).toBe(true);

    const statusResult = await requestJson(baseUrl, "/api/auth-status", {
      headers: {
        cookie: adminCookie,
      },
    });

    expect(statusResult.body.authenticated).toBe(false);
  });

  test("admin-only routes reject anonymous requests", async () => {
    const result = await requestJson(baseUrl, "/api/users", {});

    expect(result.response.status).toBe(401);
  });

  test("admin-only routes return safe user data", async () => {
    const result = await requestJson(baseUrl, "/api/users", {
      headers: {
        cookie: adminCookie,
      },
    });

    expect(result.response.status).toBe(200);
    expect(result.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ username: "admin", role: "admin" }),
        expect.objectContaining({ username: "alice", role: "user" }),
      ]),
    );
    expect(result.body[0]).not.toHaveProperty("password");
  });

  test("root, login, and home routes land unauthenticated visitors on login first", async () => {
    const rootResult = await fetch(`${baseUrl}/`, { redirect: "manual" });
    const loginResult = await fetch(`${baseUrl}/login.html`);
    const homeResult = await fetch(`${baseUrl}/home.html`, { redirect: "manual" });

    expect(rootResult.status).toBe(302);
    expect(rootResult.headers.get("location")).toBe("/login.html");
    expect(loginResult.status).toBe(200);
    expect(await loginResult.text()).toContain("Sign in to manage articles");
    expect(homeResult.status).toBe(302);
    expect(homeResult.headers.get("location")).toBe("/login.html");
  });
});
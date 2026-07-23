import { jest } from "@jest/globals";
import {
  createUser,
  deleteItem,
  deleteUser,
  getAuthStatus,
  getItems,
  getUsers,
  login,
  logout,
  updateUserPassword,
  updateUserRole,
} from "../../app/src/frontend/js/services/apiClient.js";

describe("frontend apiClient (node-compatible)", () => {
  let originalFetch;
  let originalWindow;

  beforeEach(() => {
    originalFetch = global.fetch;
    originalWindow = global.window;

    global.window = {
      location: {
        replace: jest.fn(),
      },
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    global.window = originalWindow;
  });

  test("getItems returns parsed JSON on success", async () => {
    const items = [{ _id: "1", _name: "Test" }];
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => items,
    });

    await expect(getItems()).resolves.toEqual(items);
    expect(global.fetch).toHaveBeenCalledWith("/api/articles", { cache: "no-store", credentials: "same-origin" });
  });

  test("getItems returns empty array and redirects on 401", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 401,
      ok: false,
    });

    await expect(getItems()).resolves.toEqual([]);
    expect(global.window.location.replace).toHaveBeenCalledWith("/login.html");
  });

  test("getAuthStatus throws on non-401 non-ok response", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 500,
      ok: false,
    });

    await expect(getAuthStatus()).rejects.toThrow("Request failed with status 500");
  });

  test("deleteItem calls DELETE endpoint", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 204,
      ok: true,
    });

    await expect(deleteItem("a1")).resolves.toBeUndefined();
    expect(global.fetch).toHaveBeenCalledWith("/api/articles/a1", { method: "DELETE", credentials: "same-origin" });
  });

  test("getUsers returns parsed JSON on success", async () => {
    const users = [{ id: "u1", username: "bob", role: "user" }];
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => users,
    });

    await expect(getUsers()).resolves.toEqual(users);
    expect(global.fetch).toHaveBeenCalledWith("/api/users", { cache: "no-store", credentials: "same-origin" });
  });

  test("createUser posts payload and returns created user", async () => {
    const created = { id: "u1", username: "bob", role: "user" };
    global.fetch = jest.fn().mockResolvedValue({
      status: 201,
      ok: true,
      json: async () => created,
    });

    await expect(createUser({ username: "bob", password: "pw", role: "user" })).resolves.toEqual(created);
    expect(global.fetch).toHaveBeenCalledWith("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "bob", password: "pw", role: "user" }),
      credentials: "same-origin",
    });
  });

  test("getAuthStatus returns the authenticated user state", async () => {
    const authStatus = {
      authenticated: true,
      user: { id: "u1", username: "alice", role: "admin" },
      mustChangePassword: false,
    };

    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => authStatus,
    });

    await expect(getAuthStatus()).resolves.toEqual(authStatus);
    expect(global.fetch).toHaveBeenCalledWith("/api/auth-status", { cache: "no-store", credentials: "same-origin" });
  });

  test("updateUserRole sends PATCH request", async () => {
    const updated = { id: "u1", username: "bob", role: "manager" };
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => updated,
    });

    await expect(updateUserRole("u1", "manager")).resolves.toEqual(updated);
    expect(global.fetch).toHaveBeenCalledWith("/api/users/u1/role", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "manager" }),
      credentials: "same-origin",
    });
  });

  test("updateUserPassword sends PATCH request", async () => {
    const updated = { id: "u1", username: "bob", role: "user" };
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => updated,
    });

    await expect(updateUserPassword("u1", "new-password")).resolves.toEqual(updated);
    expect(global.fetch).toHaveBeenCalledWith("/api/users/u1/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "new-password" }),
      credentials: "same-origin",
    });
  });

  test("deleteUser sends DELETE request", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 204,
      ok: true,
    });

    await expect(deleteUser("u1")).resolves.toBeUndefined();
    expect(global.fetch).toHaveBeenCalledWith("/api/users/u1", {
      method: "DELETE",
      credentials: "same-origin",
    });
  });

  test("login returns non-ok result on invalid credentials without redirect", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 401,
      ok: false,
      text: async () => JSON.stringify({ message: "authentication failed" }),
    });

    await expect(login({ username: "bad", password: "wrong" })).resolves.toEqual({
      ok: false,
      status: 401,
      message: "authentication failed",
    });

    expect(global.window.location.replace).not.toHaveBeenCalled();
  });

  test("login returns ok result on success", async () => {
    const loggedInUser = { user: { id: "u1", username: "alice", role: "admin" }, mustChangePassword: true };
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      text: async () => JSON.stringify(loggedInUser),
    });

    await expect(login({ username: "alice", password: "pw" })).resolves.toEqual({
      ok: true,
      status: 200,
      ...loggedInUser,
    });
  });

  test("logout posts to the logout endpoint", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      text: async () => JSON.stringify({ loggedOut: true }),
    });

    await expect(logout()).resolves.toEqual({ ok: true, status: 200, loggedOut: true });
    expect(global.fetch).toHaveBeenCalledWith("/api/logout", {
      method: "POST",
      credentials: "same-origin",
    });
  });
});

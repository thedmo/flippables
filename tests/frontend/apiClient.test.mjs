import { jest } from "@jest/globals";
import {
  createUser,
  deleteItem,
  getAuthStatus,
  getItems,
  getUsers,
  login,
  updateUserPassword,
  updateUserRole,
} from "../../src/frontend/js/services/apiClient.js";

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
    expect(global.fetch).toHaveBeenCalledWith("/api/articles", { cache: "no-store" });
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
    expect(global.fetch).toHaveBeenCalledWith("/api/articles/a1", { method: "DELETE" });
  });

  test("getUsers returns parsed JSON on success", async () => {
    const users = [{ id: "u1", username: "bob", role: "user" }];
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => users,
    });

    await expect(getUsers()).resolves.toEqual(users);
    expect(global.fetch).toHaveBeenCalledWith("/api/users", { cache: "no-store" });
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
    });
  });

  test("updateUserRole sends PATCH request", async () => {
    const updated = { id: "u1", username: "bob", role: "manager" };
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => updated,
    });

    await expect(updateUserRole("u1", "manager")).resolves.toEqual(updated);
    expect(global.fetch).toHaveBeenCalledWith("/api/users/u1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "manager" }),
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
    });
  });

  test("login returns non-ok result on invalid credentials without redirect", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 401,
      ok: false,
      json: async () => ({ message: "authentication failed" }),
    });

    await expect(login({ username: "bad", password: "wrong" })).resolves.toEqual({
      ok: false,
      status: 401,
      message: "authentication failed",
    });

    expect(global.window.location.replace).not.toHaveBeenCalled();
  });

  test("login returns ok result on success", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 302,
      ok: true,
    });

    await expect(login({ username: "alice", password: "pw" })).resolves.toEqual({
      ok: true,
      status: 302,
    });
  });
});

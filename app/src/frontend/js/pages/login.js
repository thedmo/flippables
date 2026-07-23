import { getAuthStatus, login } from "../services/apiClient.js";

const setMessage = (message, isError = false) => {
  const messageElement = document.getElementById("loginMessage");

  if (!messageElement) {
    return;
  }

  messageElement.textContent = message;
  messageElement.dataset.state = isError ? "error" : "info";
};

const submitLogin = async (event) => {
  event.preventDefault();

  const username = document.getElementById("usernameInput")?.value?.trim() || "";
  const password = document.getElementById("passwordInput")?.value || "";

  const result = await login({ username, password });

  if (!result.ok) {
    setMessage(result.message || "Login failed.", true);
    return;
  }

  window.location.replace("/home.html");
};

const init = async () => {
  const status = await getAuthStatus();

  if (status?.authenticated) {
    window.location.replace("/home.html");
    return;
  }

  const loginForm = document.getElementById("loginForm");
  loginForm?.addEventListener("submit", submitLogin);
};

document.addEventListener("DOMContentLoaded", () => {
  void init();
});
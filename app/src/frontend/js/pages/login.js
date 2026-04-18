import { login } from "../services/apiClient.js";

function getFormPayload(form) {
  const formData = new FormData(form);
  return {
    username: String(formData.get("username") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

function initializeLoginForm() {
  const loginForm = document.getElementById("login-form");
  if (!loginForm) return;

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = loginForm.querySelector("button[type='submit']");
    if (submitButton) {
      submitButton.disabled = true;
    }

    try {
      const payload = getFormPayload(loginForm);
      const result = await login(payload);

      if (result.ok) {
        window.location.replace("/home.html");
        return;
      }

      window.alert("Wrong username or password.");
    } catch (error) {
      console.error("Login failed:", error);
      window.alert("Login failed. Please try again.");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", initializeLoginForm);

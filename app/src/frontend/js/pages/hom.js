import {
  createUser,
  deleteItem,
  getAuthStatus,
  getItems,
  getUsers,
  logout,
  updateUserPassword,
  updateUserRole,
  deleteAllItems,
} from "../services/apiClient.js";

let currentAuthStatus = null;

async function onArticleClick(articleObj) {
  const articleJson = JSON.parse(articleObj);

  const articleForm = document.getElementById("article-detail");
  articleForm.setItemDetails(articleJson);
}

async function onDeleteClick(articleObj) {
  const articleJson = JSON.parse(articleObj);

  if (!articleJson?._id) {
    window.alert("This item cannot be deleted because it has no id.");
    return;
  }

  const isConfirmed = window.confirm(`Delete article \"${articleJson._name || "unknown"}\"?`);
  if (!isConfirmed) return;

  try {
    await deleteItem(articleJson._id);
    await refreshArticleList();

    const articleForm = document.getElementById("article-detail");
    articleForm?.setItemDetails?.(null);
  } catch (error) {
    console.error("Error deleting article:", error);
    window.alert("Delete failed. Please try again.");
  }
}

async function populateListEntryEventListeners() {
  const sidebar = document.getElementById("sidebar-component");
  const rowButtons = sidebar.querySelectorAll(".articleRowButton");

  rowButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      const isDeleteClick = event.target.closest(".articleRowDelete");

      if (isDeleteClick) {
        onDeleteClick(button.dataset.article);
        return;
      }

      onArticleClick(button.dataset.article);
    });
  });
}

async function populateArticleList() {
  const sidebar = document.getElementById("sidebar-component");
  if (!sidebar) return;

  try {
    const articleJson = await getItems();
    sidebar.renderArticles(articleJson);
  } catch (error) {
    console.error("Error loading articles:", error);
  }
}

async function refreshArticleList() {
  await populateArticleList();
  await populateListEntryEventListeners();
  initializeSettingsButton();
  initializeLogoutButton();
}

async function ensureAuthenticated() {
  try {
    const status = await getAuthStatus();
    if (!status?.authenticated) {
      return null;
    }

    sessionStorage.setItem("loggedInUser", status.username || "unknown");
    currentAuthStatus = status;
    return status;
  } catch (error) {
    console.error("Error checking auth status:", error);
    return null;
  }
}

function populateCurrentUser() {
  const sidebar = document.getElementById("sidebar-component");
  if (!sidebar?.setCurrentUser) return;

  const username = currentAuthStatus?.username || sessionStorage.getItem("loggedInUser") || "unknown";
  sidebar.setCurrentUser(username);
}

async function refreshUsers() {
  const userManagement = document.getElementById("user-management");
  if (!userManagement?.setUsers) return;

  if (!["admin", "manager"].includes(currentAuthStatus?.role)) {
    userManagement.setUsers([]);
    return;
  }

  const users = await getUsers();
  userManagement.setUsers(users);
}

function initializeUserManagement() {
  const userManagement = document.getElementById("user-management");
  if (!userManagement) return;

  userManagement.setAuthStatus?.(currentAuthStatus);
  userManagement.setHandlers?.({
    onReload: async () => {
      try {
        await refreshUsers();
      } catch (error) {
        console.error("Error loading users:", error);
        window.alert("Could not reload users.");
      }
    },
    onCreateUser: async (payload) => {
      try {
        await createUser(payload);
        await refreshUsers();
      } catch (error) {
        console.error("Error creating user:", error);
        window.alert("Could not create user.");
      }
    },
    onChangeRole: async ({ userId, role }) => {
      try {
        await updateUserRole(userId, role);
        await refreshUsers();
      } catch (error) {
        console.error("Error updating role:", error);
        window.alert("Could not update user role.");
      }
    },
    onChangePassword: async ({ userId, password }) => {
      try {
        await updateUserPassword(userId, password);
        await refreshUsers();
      } catch (error) {
        console.error("Error updating password:", error);
        window.alert("Could not update password.");
      }
    },
    onDeleteAll: async () => {
      await deleteAllItems();
      await refreshArticleList();
    },
  });
}

function initializeLogoutButton() {
  const logoutButton = document.getElementById("logout-button");
  if (!logoutButton) return;

  logoutButton.onclick = async () => {
    try {
      await logout();
      sessionStorage.removeItem("loggedInUser");
      window.location.replace("/login.html");
    } catch (error) {
      console.error("Error during logout:", error);
      window.alert("Logout failed. Please try again.");
    }
  };
}

function initializeSettingsButton() {
  const settingsButton = document.getElementById("settings-button");
  const userManagement = document.getElementById("user-management");

  if (!settingsButton || !userManagement) return;

  settingsButton.onclick = () => {
    userManagement.open?.();
  };
}

function connectSubmitEvent() {
  const articleForm = document.querySelector("#article-detail");

  articleForm.addEventListener("formSubmitted", (event) => {
    refreshArticleList();
  });
}

async function initialize() {
  const status = await ensureAuthenticated();
  if (!status) {
    return;
  }

  populateCurrentUser();
  await refreshArticleList();
  initializeUserManagement();
  await refreshUsers();
  connectSubmitEvent();
}

document.addEventListener("DOMContentLoaded", initialize);

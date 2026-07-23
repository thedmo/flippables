import {
  createUser,
  deleteItem,
  deleteUser,
  getAuthStatus,
  getItems,
  getUsers,
  logout,
  uploadArticleImage,
  updateItem,
  updateUserPassword,
  updateUserRole,
} from "../services/apiClient.js";

const expandedArticleIds = new Set();
let currentAuthenticatedUser = null;
let draftImagePaths = [];
let editingArticleId = null;
let editingArticleStatus = "available";

const setMessage = (elementId, message, state = "info") => {
  const element = document.getElementById(elementId);

  if (!element) {
    return;
  }

  element.textContent = message;
  element.dataset.state = state;
};

const renderItems = (items) => {
  const container = document.getElementById("itemsContainer");

  if (!container) {
    return;
  }

  if (!Array.isArray(items) || !items.length) {
    container.innerHTML = '<div class="item-card"><p class="item-title">No articles yet.</p><p class="item-meta">Create the first draft to get started.</p></div>';
    return;
  }

  container.innerHTML = items
    .map((item) => {
      const articleId = item?._id || "";
      const title = item?._name || "Untitled article";
      const description = item?._description || "No description provided.";
      const status = item?._status === "sold" ? "Sold" : "Available";
      const isExpanded = expandedArticleIds.has(articleId);
      const imagePreview = Array.isArray(item?._imagePaths) && item._imagePaths.length
        ? `<img class="article-image" src="/api/articles/images?path=${encodeURIComponent(item._imagePaths[0])}" alt="${title}">`
        : `<div class="article-image article-image--fallback">${title}</div>`;
      const imageGallery = Array.isArray(item?._imagePaths) && item._imagePaths.length
        ? `<div class="article-gallery">${item._imagePaths
            .map((imagePath) => `<img class="article-thumb" src="/api/articles/images?path=${encodeURIComponent(imagePath)}" alt="${title}">`)
            .join("")}</div>`
        : "";

      return `
        <article class="item-card ${isExpanded ? "item-card--expanded" : ""}" data-article-id="${articleId}">
          <button class="item-card__toggle" type="button" data-action="toggle" aria-expanded="${isExpanded}">
            ${imagePreview}
            <div class="item-card__summary">
              <h3 class="item-title">${title}</h3>
              <p class="item-meta">${description}</p>
              <p class="item-meta">Status: ${status}</p>
            </div>
          </button>

          <div class="item-card__actions">
            <button type="button" data-action="edit">Edit</button>
            <label class="inline-control">
              <input type="checkbox" data-action="sold-toggle" ${item?._status === "sold" ? "checked" : ""}>
              <span>Sold</span>
            </label>
            <button type="button" data-action="delete">Delete</button>
          </div>

          <div class="item-card__details" ${isExpanded ? "" : "hidden"}>
            <p class="item-meta"><strong>Starting price:</strong> ${item?._initialPrice ?? 0}</p>
            <p class="item-meta"><strong>Direct price:</strong> ${item?._instantBuyPrice ?? 0}</p>
            <p class="item-meta"><strong>Selling price:</strong> ${item?._sellingPrice ?? 0}</p>
            ${imageGallery}
          </div>
        </article>
      `;
    })
    .join("");

  container.querySelectorAll("[data-action='toggle']").forEach((button) => {
    button.addEventListener("click", (event) => {
      const card = event.currentTarget.closest("[data-article-id]");
      const articleId = card?.dataset?.articleId;

      if (!articleId) return;

      if (expandedArticleIds.has(articleId)) {
        expandedArticleIds.delete(articleId);
      } else {
        expandedArticleIds.add(articleId);
      }

      renderItems(items);
    });
  });

  container.querySelectorAll("[data-action='sold-toggle']").forEach((checkbox) => {
    checkbox.addEventListener("change", async (event) => {
      const card = event.currentTarget.closest("[data-article-id]");
      const articleId = card?.dataset?.articleId;
      const article = items.find((candidate) => candidate?._id === articleId);

      if (!article) return;

      await updateItem({
        ...article,
        _status: event.currentTarget.checked ? "sold" : "available",
      });

      renderItems(await getItems());
    });
  });

  container.querySelectorAll("[data-action='edit']").forEach((button) => {
    button.addEventListener("click", (event) => {
      const card = event.currentTarget.closest("[data-article-id]");
      const articleId = card?.dataset?.articleId;
      const article = items.find((candidate) => candidate?._id === articleId);

      if (!article) {
        return;
      }

      openArticleDraft(article);
    });
  });

  container.querySelectorAll("[data-action='delete']").forEach((button) => {
    button.addEventListener("click", async (event) => {
      const card = event.currentTarget.closest("[data-article-id]");
      const articleId = card?.dataset?.articleId;

      if (!articleId) return;

      await deleteItem(articleId);
      expandedArticleIds.delete(articleId);
      renderItems(await getItems());
    });
  });
};

const renderUsers = (users) => {
  const container = document.getElementById("usersContainer");

  if (!container) {
    return;
  }

  if (!Array.isArray(users) || !users.length) {
    container.innerHTML = '<div class="user-card"><p class="item-title">No users yet.</p></div>';
    return;
  }

  container.innerHTML = users
    .map((user) => {
      const isSelf = currentAuthenticatedUser?.id === user?.id;
      const selfLabel = isSelf ? " (you)" : "";

      return `
        <article class="user-card" data-user-id="${user?.id || ""}">
          <div class="user-card__header">
            <div>
              <h3 class="item-title">${user?.username || "Unnamed user"}${selfLabel}</h3>
              <p class="item-meta">ID: ${user?.id || "-"}</p>
            </div>
            <p class="item-meta">Role: ${user?.role || "user"}</p>
          </div>

          <div class="user-card__actions">
            <label class="inline-control">
              <span>Role</span>
              <select data-action="user-role-select">
                <option value="user" ${user?.role === "user" ? "selected" : ""}>User</option>
                <option value="manager" ${user?.role === "manager" ? "selected" : ""}>Manager</option>
                <option value="admin" ${user?.role === "admin" ? "selected" : ""}>Admin</option>
              </select>
            </label>
            <button type="button" data-action="save-role">Save role</button>

            <label class="inline-control inline-control--wide">
              <span>New password</span>
              <input type="password" data-action="user-password-input" autocomplete="new-password" placeholder="Leave empty to keep current password">
            </label>
            <button type="button" data-action="save-password">Save password</button>

            <button type="button" data-action="delete-user" ${isSelf ? "disabled" : ""}>Delete</button>
          </div>
        </article>
      `;
    })
    .join("");

  container.querySelectorAll("[data-action='save-role']").forEach((button) => {
    button.addEventListener("click", async (event) => {
      const card = event.currentTarget.closest("[data-user-id]");
      const userId = card?.dataset?.userId;
      const selectedRole = card?.querySelector("[data-action='user-role-select']")?.value;

      if (!userId || !selectedRole) {
        return;
      }

      await updateUserRole(userId, selectedRole);
      setMessage("userMessage", "User role updated.", "success");
      await refreshUsers();
    });
  });

  container.querySelectorAll("[data-action='save-password']").forEach((button) => {
    button.addEventListener("click", async (event) => {
      const card = event.currentTarget.closest("[data-user-id]");
      const userId = card?.dataset?.userId;
      const passwordInput = card?.querySelector("[data-action='user-password-input']");
      const newPassword = passwordInput?.value || "";

      if (!userId || !newPassword.trim()) {
        setMessage("userMessage", "Password is required.", "error");
        return;
      }

      await updateUserPassword(userId, newPassword);
      if (passwordInput) {
        passwordInput.value = "";
      }
      setMessage("userMessage", "User password updated.", "success");
    });
  });

  container.querySelectorAll("[data-action='delete-user']").forEach((button) => {
    button.addEventListener("click", async (event) => {
      const card = event.currentTarget.closest("[data-user-id]");
      const userId = card?.dataset?.userId;

      if (!userId || userId === currentAuthenticatedUser?.id) {
        return;
      }

      if (!window.confirm("Delete this user?")) {
        return;
      }

      await deleteUser(userId);
      setMessage("userMessage", "User deleted.", "success");
      await refreshUsers();
    });
  });
};

const refreshUsers = async () => {
  renderUsers(await getUsers());
};

const escapeCsvValue = (value) => {
  const normalized = String(value ?? "");
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replaceAll('"', '""')}"`;
  }

  return normalized;
};

const downloadCsv = (items) => {
  const availableItems = items.filter((item) => item?._status !== "sold");
  const header = ["title", "description", "startingPrice", "directPrice", "sellingPrice", "status"];
  const rows = availableItems.map((item) => [
    item?._name,
    item?._description,
    item?._initialPrice ?? 0,
    item?._instantBuyPrice ?? 0,
    item?._sellingPrice ?? 0,
    item?._status ?? "available",
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map(escapeCsvValue).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "flippables-products.csv";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const showPasswordPrompt = (user) => {
  const prompt = document.getElementById("passwordPrompt");

  if (!prompt) {
    return;
  }

  prompt.hidden = false;
  setMessage("passwordMessage", `Welcome ${user?.username || "user"}. Set a new password before continuing.`, "info");
};

const hidePasswordPrompt = () => {
  const prompt = document.getElementById("passwordPrompt");

  if (prompt) {
    prompt.hidden = true;
  }
};

const renderDraftImages = () => {
  const container = document.getElementById("draftImagesContainer");

  if (!container) {
    return;
  }

  if (!draftImagePaths.length) {
    container.innerHTML = '<p class="item-meta">No images uploaded yet.</p>';
    return;
  }

  container.innerHTML = draftImagePaths
    .map((imagePath, index) => {
      return `
        <div class="draft-image" data-draft-index="${index}">
          <img class="article-thumb" src="/api/articles/images?path=${encodeURIComponent(imagePath)}" alt="Draft upload ${index + 1}">
          <button type="button" data-action="remove-draft-image">Remove</button>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("[data-action='remove-draft-image']").forEach((button) => {
    button.addEventListener("click", (event) => {
      const draftCard = event.currentTarget.closest("[data-draft-index]");
      const draftIndex = Number(draftCard?.dataset?.draftIndex);

      if (Number.isNaN(draftIndex)) {
        return;
      }

      draftImagePaths.splice(draftIndex, 1);
      renderDraftImages();
    });
  });
};

const syncDraftModeLabel = () => {
  const label = document.getElementById("draftModeLabel");

  if (!label) {
    return;
  }

  label.textContent = editingArticleId ? "Editing existing article" : "Creating a new article";
};

const openArticleDraft = (article = null) => {
  const form = document.getElementById("newItemForm");
  const draftForm = document.getElementById("newItemDraftForm");
  const titleInput = document.getElementById("titleInput");
  const descriptionInput = document.getElementById("descriptionInput");
  const initialPriceInput = document.getElementById("initialPriceInput");
  const instantBuyPriceInput = document.getElementById("instantBuyPriceInput");
  const sellingPriceInput = document.getElementById("sellingPriceInput");

  editingArticleId = article?._id || null;
  editingArticleStatus = article?._status || "available";
  draftImagePaths = Array.isArray(article?._imagePaths) ? [...article._imagePaths] : [];

  if (titleInput) {
    titleInput.value = article?._name || "";
  }

  if (descriptionInput) {
    descriptionInput.value = article?._description || "";
  }

  if (initialPriceInput) {
    initialPriceInput.value = article?._initialPrice ?? "";
  }

  if (instantBuyPriceInput) {
    instantBuyPriceInput.value = article?._instantBuyPrice ?? "";
  }

  if (sellingPriceInput) {
    sellingPriceInput.value = article?._sellingPrice ?? "";
  }

  syncDraftModeLabel();
  renderDraftImages();

  if (form) {
    form.hidden = false;
  }

  draftForm?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const closeArticleDraft = () => {
  const form = document.getElementById("newItemForm");
  const draftForm = document.getElementById("newItemDraftForm");

  editingArticleId = null;
  editingArticleStatus = "available";
  draftImagePaths = [];
  draftForm?.reset();
  syncDraftModeLabel();
  renderDraftImages();

  if (form) {
    form.hidden = true;
  }
};

const initArticleComposer = () => {
  const addButton = document.getElementById("addNewItemButton");
  const resetButton = document.getElementById("resetButton");
  const newItemForm = document.getElementById("newItemForm");
  const draftForm = document.getElementById("newItemDraftForm");
  const draftImageInput = document.getElementById("draftImageInput");

  addButton?.addEventListener("click", () => {
    openArticleDraft();
  });

  resetButton?.addEventListener("click", (event) => {
    event.preventDefault();

    closeArticleDraft();
  });

  draftImageInput?.addEventListener("change", async (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    for (const file of selectedFiles) {
      const uploadResult = await uploadArticleImage(file);
      if (uploadResult?.relativePath) {
        draftImagePaths.push(uploadResult.relativePath);
      }
    }

    if (draftImageInput) {
      draftImageInput.value = "";
    }

    renderDraftImages();
  });

  draftForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = document.getElementById("titleInput")?.value?.trim() || "";
    const description = document.getElementById("descriptionInput")?.value?.trim() || "";
    const initialPrice = document.getElementById("initialPriceInput")?.value || "0";
    const instantBuyPrice = document.getElementById("instantBuyPriceInput")?.value || "0";
    const sellingPrice = document.getElementById("sellingPriceInput")?.value || "0";

    if (!title) {
      setMessage("itemMessage", "Title is required.", "error");
      return;
    }

    await updateItem({
      _id: editingArticleId || undefined,
      _name: title,
      _description: description,
      _status: editingArticleStatus,
      _imagePaths: draftImagePaths,
      _initialPrice: Number(initialPrice),
      _instantBuyPrice: Number(instantBuyPrice),
      _sellingPrice: Number(sellingPrice),
    });

    closeArticleDraft();

    setMessage("itemMessage", "Article saved.", "success");
    renderItems(await getItems());
  });
};

const initAdminPanel = async (user) => {
  const panel = document.getElementById("adminPanel");
  const toggleButton = document.getElementById("toggleAdminPanelButton");
  const closeButton = document.getElementById("closeAdminPanelButton");
  const createUserForm = document.getElementById("createUserForm");

  if (!panel || user?.role !== "admin") {
    return;
  }

  if (toggleButton) {
    toggleButton.hidden = false;
    toggleButton.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      toggleButton.textContent = panel.hidden ? "Manage users" : "Close users";
    });
  }

  closeButton?.addEventListener("click", () => {
    panel.hidden = true;
    if (toggleButton) {
      toggleButton.textContent = "Manage users";
    }
  });

  createUserForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document.getElementById("newUserNameInput")?.value?.trim() || "";
    const password = document.getElementById("newUserPasswordInput")?.value || "";
    const role = document.getElementById("newUserRoleInput")?.value || "user";

    if (!username || !password.trim()) {
      setMessage("userMessage", "Username and password are required.", "error");
      return;
    }

    await createUser({ username, password, role });
    createUserForm.reset();
    setMessage("userMessage", "User created.", "success");
    await refreshUsers();
  });

  await refreshUsers();
};

const initPasswordChange = (user) => {
  const form = document.getElementById("passwordForm");

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nextPassword = document.getElementById("newPasswordInput")?.value || "";
    const confirmPassword = document.getElementById("confirmPasswordInput")?.value || "";

    if (!nextPassword.trim()) {
      setMessage("passwordMessage", "Password is required.", "error");
      return;
    }

    if (nextPassword !== confirmPassword) {
      setMessage("passwordMessage", "Passwords do not match.", "error");
      return;
    }

    await updateUserPassword(user.id, nextPassword);
    hidePasswordPrompt();
    setMessage("authStatus", "Password updated. You are ready to continue.", "success");
  });
};

const initLogout = () => {
  const logoutButton = document.getElementById("logoutButton");

  logoutButton?.addEventListener("click", async () => {
    await logout();
    window.location.replace("/login.html");
  });
};

const initCsvExport = () => {
  const exportButton = document.getElementById("exportCsvButton");

  exportButton?.addEventListener("click", async () => {
    downloadCsv(await getItems());
    setMessage("authStatus", "CSV export downloaded.", "success");
  });
};

const init = async () => {
  const status = await getAuthStatus();

  if (!status?.authenticated) {
    window.location.replace("/login.html");
    return;
  }

  currentAuthenticatedUser = status.user;
  setMessage("authStatus", `Signed in as ${status.user?.username || "user"} (${status.user?.role || "user"})`, "info");
  initLogout();
  initCsvExport();
  initArticleComposer();
  syncDraftModeLabel();
  renderItems(await getItems());
  renderDraftImages();
  await initAdminPanel(status.user);

  if (status.mustChangePassword) {
    showPasswordPrompt(status.user);
    initPasswordChange(status.user);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  void init();
});
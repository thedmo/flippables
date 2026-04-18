import { getTemplate } from "../utils/templateloader.js";

class UserManagementComponent extends HTMLElement {
  constructor() {
    super();
    this.authStatus = null;
    this.users = [];
    this.ui = {};
    this.handlers = {
      onCreateUser: null,
      onChangeRole: null,
      onChangePassword: null,
      onReload: null,
      onDeleteAll: null,
    };
  }

  async connectedCallback() {
    const template = await getTemplate("user-management-template");
    const nodes = template.cloneNode(true);
    this.append(nodes);
    this.cacheUIReferences();
    this.connectListeners();
  }

  cacheUIReferences() {
    this.ui.overlay = this.querySelector("#userManagementOverlay");
    this.ui.closeButton = this.querySelector("#close-user-management");
    this.ui.adminManagerView = this.querySelector("#admin-manager-view");
    this.ui.userView = this.querySelector("#user-view");
    this.ui.createForm = this.querySelector("#create-user-form");
    this.ui.createUsernameInput = this.querySelector("#create-username");
    this.ui.createPasswordInput = this.querySelector("#create-password");
    this.ui.createRoleSelect = this.querySelector("#create-role");
    this.ui.reloadButton = this.querySelector("#reload-users");
    this.ui.userList = this.querySelector("#user-list");
    this.ui.changePasswordForm = this.querySelector("#change-password-form");
    this.ui.changePasswordInput = this.querySelector("#change-password");
    this.ui.deleteAllButton = this.querySelector("#deleteAllButton");
  }

  connectListeners() {
    if (this.ui.closeButton) {
      this.ui.closeButton.addEventListener("click", () => this.close());
    }

    if (this.ui.createForm) {
      this.ui.createForm.addEventListener("submit", (e) => this.handleCreateUser(e));
    }

    if (this.ui.reloadButton) {
      this.ui.reloadButton.addEventListener("click", () => this.handlers.onReload?.());
    }

    if (this.ui.changePasswordForm) {
      this.ui.changePasswordForm.addEventListener("submit", (e) => this.handleChangePassword(e));
    }

    // Close on overlay background click
    if (this.ui.overlay) {
      this.ui.overlay.addEventListener("click", (e) => {
        if (e.target === this.ui.overlay) {
          this.close();
        }
      });
    }
  }

  setAuthStatus(authStatus) {
    this.authStatus = authStatus;
    this.render();
  }

  setUsers(users) {
    this.users = Array.isArray(users) ? users : [];
    this.render();
  }

  setHandlers(handlers) {
    this.handlers = { ...this.handlers, ...(handlers || {}) };
    this.render();
  }

  open() {
    if (this.ui.overlay) {
      this.ui.overlay.classList.remove("hidden");
      this.ui.overlay.setAttribute("aria-hidden", "false");
    }
  }

  close() {
    if (this.ui.overlay) {
      this.ui.overlay.classList.add("hidden");
      this.ui.overlay.setAttribute("aria-hidden", "true");
    }
  }

  canManageUsers() {
    return this.authStatus?.role === "admin" || this.authStatus?.role === "manager";
  }

  /**
   * gets if current logged in user is of role admin
   */
  isAdmin() {
    return this.authStatus?.role === "admin";
  }

  canManagerManageUser(user) {
    if (this.authStatus?.role !== "manager") return false;
    if (!user) return false;
    if (user.id === this.authStatus?.id) return true;
    return user.role === "user";
  }

  canEditPassword(user) {
    if (!user) return false;
    if (this.authStatus?.role === "admin") return true;
    return this.canManagerManageUser(user);
  }

  canEditRole(user) {
    if (!user) return false;
    return this.authStatus?.role === "admin";
  }

  roleOptionsForCreate() {
    if (this.authStatus?.role === "admin") {
      return ["user", "manager", "admin"];
    }

    return ["user"];
  }

  createRoleSelect(selectedRole, id) {
    const roleSelect = document.createElement("select");
    roleSelect.id = id;

    for (const role of ["user", "manager", "admin"]) {
      const option = document.createElement("option");
      option.value = role;
      option.textContent = role;
      option.selected = role === selectedRole;
      roleSelect.appendChild(option);
    }

    return roleSelect;
  }

  createUserRow(user) {
    const canChangeRole = this.canEditRole(user);
    const canChangePassword = this.canEditPassword(user);

    const listItem = document.createElement("li");
    listItem.classList.add("userRow");

    const title = document.createElement("p");
    title.classList.add("userRowTitle");
    title.textContent = user.username;
    listItem.appendChild(title);

    const roleActions = document.createElement("div");
    roleActions.classList.add("userRowActions");

    if (canChangeRole) {
      const roleLabel = document.createElement("label");
      roleLabel.classList.add("compactField");
      roleLabel.htmlFor = `role-select-${user.id}`;
      roleLabel.textContent = "Role";

      const roleSelect = this.createRoleSelect(user.role, `role-select-${user.id}`);

      const saveRoleButton = document.createElement("button");
      saveRoleButton.type = "button";
      saveRoleButton.classList.add("save-role-button");
      saveRoleButton.textContent = "Save role";
      saveRoleButton.onclick = async () => {
        const role = roleSelect.value;
        if (!role) return;
        await this.handlers.onChangeRole?.({ userId: user.id, role });
      };

      roleActions.appendChild(roleLabel);
      roleActions.appendChild(roleSelect);
      roleActions.appendChild(saveRoleButton);
    } else {
      const roleBadge = document.createElement("span");
      roleBadge.classList.add("roleBadge");
      roleBadge.textContent = user.role;
      roleActions.appendChild(roleBadge);
    }

    listItem.appendChild(roleActions);

    const passwordActions = document.createElement("div");
    passwordActions.classList.add("userRowActions");

    if (canChangePassword) {
      const passwordLabel = document.createElement("label");
      passwordLabel.classList.add("compactField");
      passwordLabel.htmlFor = `password-input-${user.id}`;
      passwordLabel.textContent = "New password";

      const passwordInput = document.createElement("input");
      passwordInput.id = `password-input-${user.id}`;
      passwordInput.type = "password";
      passwordInput.minLength = 3;

      const savePasswordButton = document.createElement("button");
      savePasswordButton.type = "button";
      savePasswordButton.classList.add("save-password-button");
      savePasswordButton.textContent = "Set password";
      savePasswordButton.onclick = async () => {
        const password = passwordInput.value;

        if (!password) {
          window.alert("Password is required.");
          return;
        }

        await this.handlers.onChangePassword?.({ userId: user.id, password });
      };

      passwordActions.appendChild(passwordLabel);
      passwordActions.appendChild(passwordInput);
      passwordActions.appendChild(savePasswordButton);
    } else {
      const mutedBadge = document.createElement("span");
      mutedBadge.classList.add("roleBadge", "muted");
      mutedBadge.textContent = "No access";
      passwordActions.appendChild(mutedBadge);
    }

    listItem.appendChild(passwordActions);

    return listItem;
  }

  renderCreateRoleOptions() {
    if (!this.ui.createRoleSelect) return;

    this.ui.createRoleSelect.innerHTML = "";
    const availableRoles = this.roleOptionsForCreate();

    for (const role of availableRoles) {
      const option = document.createElement("option");
      option.value = role;
      option.textContent = role;
      this.ui.createRoleSelect.appendChild(option);
    }
  }

  renderUserList() {
    if (!this.ui.userList) return;

    this.ui.userList.innerHTML = "";

    if (!this.users.length) {
      const emptyState = document.createElement("li");
      emptyState.textContent = "No users available.";
      this.ui.userList.appendChild(emptyState);
      return;
    }

    for (const user of this.users) {
      this.ui.userList.appendChild(this.createUserRow(user));
    }
  }

  renderDeleteAllButton() {
    this.ui.deleteAllButton.addEventListener("click", async () => {
      this.handlers.onDeleteAll?.();
    });
  }

  async handleCreateUser(event) {
    event.preventDefault();

    const username = this.ui.createUsernameInput?.value.trim();
    const password = this.ui.createPasswordInput?.value;
    const role = this.ui.createRoleSelect?.value;

    if (!username || !password || !role) {
      window.alert("Username, password and role are required.");
      return;
    }

    await this.handlers.onCreateUser?.({ username, password, role });
    this.ui.createForm?.reset();
  }

  async handleChangePassword(event) {
    event.preventDefault();

    const password = this.ui.changePasswordInput?.value;

    if (!password) {
      window.alert("Password is required.");
      return;
    }

    // Change password for current user
    if (this.authStatus?.id) {
      await this.handlers.onChangePassword?.({ userId: this.authStatus.id, password });
      this.ui.changePasswordForm?.reset();
    }
  }

  render() {
    if (!this.ui.overlay) {
      return;
    }

    const isAdminOrManager = this.canManageUsers();

    if (isAdminOrManager) {
      // Show admin/manager view
      this.ui.adminManagerView?.classList.remove("hidden");
      this.ui.userView?.classList.add("hidden");
      this.renderCreateRoleOptions();
      this.renderUserList();
      this.renderDeleteAllButton();
    } else if (this.authStatus?.role === "user") {
      // Show user view (password only)
      this.ui.adminManagerView?.classList.add("hidden");
      this.ui.userView?.classList.remove("hidden");
    }
  }
}

customElements.define("user-management-component", UserManagementComponent);

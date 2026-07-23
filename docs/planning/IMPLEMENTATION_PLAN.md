# Backend Implementation Plan

## Goal

Implement the backend use cases for authentication, user management, article CRUD, and image handling based on the current codebase and the updated requirements.

## Progress Tracker

- [x] Review current backend implementation and requirements
- [x] Identify existing authentication and user-management building blocks
- [x] Implement authentication flow (login, logout, auth-status)
- [x] Protect article and user-management routes with authentication
- [x] Implement user management endpoints (list, create, password change, role update, delete)
- [x] Harden article and image handling behavior
- [x] Add and update backend tests
- [x] Verify implementation end to end
- [x] Implement the login form and submit flow
- [x] Implement logout behavior in the UI
- [x] Show login state and redirect authenticated users appropriately
- [x] Support the initial administrator password setup flow
- [x] Add or update frontend tests for API client behavior and storage utilities

## Phase 1 — Authentication Foundation

### Objectives
- Implement a real login flow.
- Add logout support.
- Add an auth-status endpoint.
- Protect sensitive routes.

### Tasks
- [x] Replace the placeholder login controller logic with actual credential validation. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-02 Authenticate User Login.
- [x] Add session or request-level authentication state handling. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-03 Log Out User, UC-04 Check Authentication State.
- [x] Add route protection for article and user-management operations. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-09 List Articles, UC-05 Create a User Account.
- [x] Ensure unauthenticated requests receive clear error responses. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-02 Authenticate User Login, UC-04 Check Authentication State.

### Files
- [app/src/backend/controller/loginController.mjs](app/src/backend/controller/loginController.mjs)
- [app/src/backend/controller/mainController.mjs](app/src/backend/controller/mainController.mjs)
- [app/src/backend/persistence/userStorageService.mjs](app/src/backend/persistence/userStorageService.mjs)

## Phase 2 — User Management APIs

### Objectives
- Expose user-management operations through the backend.
- Support create, list, password update, role update, and deletion.
- Enforce admin safeguards.

### Tasks
- [x] Add a safe user-list endpoint. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-05 Create a User Account.
- [x] Add a create-user endpoint with validation and duplicate-name checks. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-05 Create a User Account.
- [x] Add a password-change endpoint. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-06 Update User Password.
- [x] Add a role-update endpoint. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-07 Update User Role.
- [x] Add a delete-user endpoint with self-protection rules. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-08 Delete a User.

### Files
- [app/src/backend/controller/loginController.mjs](app/src/backend/controller/loginController.mjs)
- [app/src/backend/persistence/userStorageService.mjs](app/src/backend/persistence/userStorageService.mjs)
- [app/src/backend/models/User.mjs](app/src/backend/models/User.mjs)

## Phase 3 — Article and Image Flow Hardening

### Objectives
- Ensure article operations work within the authenticated model.
- Keep image upload and retrieval behavior secure and consistent.

### Tasks
- [x] Protect article CRUD routes. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-09 List Articles, UC-10 Create or Update an Article, UC-11 Delete an Article.
- [x] Validate article payloads before persistence. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-10 Create or Update an Article.
- [x] Preserve current image upload/download behavior while improving security. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-12 Upload an Article Image, UC-13 Retrieve an Article Image.
- [x] Handle cleanup for article-related images where appropriate. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-11 Delete an Article.

### Files
- [app/src/backend/controller/articleController.mjs](app/src/backend/controller/articleController.mjs)
- [app/src/backend/persistence/itemsStoreService.mjs](app/src/backend/persistence/itemsStoreService.mjs)
- [app/src/backend/models/Article.mjs](app/src/backend/models/Article.mjs)

## Phase 4 — Testing and Verification

### Objectives
- Cover the new authentication and user-management behavior.
- Prevent regressions in article and image handling.

### Tasks
- [x] Add tests for successful and failed login. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-02 Authenticate User Login.
- [x] Add tests for logout and auth-status behavior. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-03 Log Out User, UC-04 Check Authentication State.
- [x] Add tests for create-user, password change, role update, and delete safeguards. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-05 Create a User Account, UC-06 Update User Password, UC-07 Update User Role, UC-08 Delete a User.
- [x] Run the relevant test suite and fix issues. Related requirements: [app/src/backend/requirements.md](app/src/backend/requirements.md) — UC-01 Initialize Backend Storage through UC-13 Retrieve an Article Image.

### Files
- [tests/backend/authService.test.mjs](tests/backend/authService.test.mjs)
- [tests/backend/userStorageService.test.mjs](tests/backend/userStorageService.test.mjs)

## Phase 5 — Frontend Authentication and Session UX

### Objectives
- Provide the user-facing login and logout experience.
- Ensure the UI reflects authentication state.
- Support the initial admin password flow.

### Tasks
- [x] Implement the login form and submit flow. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-10 Log In.
- [x] Implement logout behavior in the UI. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-11 Log Out.
- [x] Show login state and redirect authenticated users appropriately. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-10 Log In, UC-11 Log Out.
- [x] Support the initial administrator password setup flow. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-12 Set Initial Administrator Password.

### Files
- [app/src/frontend/html/login.html](app/src/frontend/html/login.html)
- [app/src/frontend/js/pages/home.js](app/src/frontend/js/pages/home.js)
- [app/src/frontend/js/services/apiClient.js](app/src/frontend/js/services/apiClient.js)

## Phase 6 — Frontend Article Management UX

### Objectives
- Display the article list and allow full CRUD interaction.
- Support image preview, expansion, sold-state updates, and deletion.

### Tasks
- [x] Render the article list with image preview or title fallback. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-01 View Article List.
- [x] Implement the article creation form and overlay behavior. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-02 Open Article Creation Form, UC-03 Enter Article Details, UC-04 Save a New Article, UC-05 Abort Article Creation.
- [x] Implement editing for existing article details. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-06 Expand Article Details, UC-10 Create or Update an Article.
- [x] Implement article expansion to show full details. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-06 Expand Article Details.
- [x] Implement sold-state toggling and article deletion. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-07 Update Sold State, UC-08 Delete an Article.

### Files
- [app/src/frontend/html/home.html](app/src/frontend/html/home.html)
- [app/src/frontend/js/pages/home.js](app/src/frontend/js/pages/home.js)
- [app/src/frontend/css/styles.css](app/src/frontend/css/styles.css)

## Phase 7 — Frontend Export and User Administration UX

### Objectives
- Provide CSV export and admin user-management screens.
- Keep the interface aligned with the backend APIs.

### Tasks
- [x] Implement the CSV export action. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-09 Export Products as CSV.
- [x] Implement admin screens for creating, editing, and deleting users. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-13 Create a User, UC-14 Alter a User, UC-15 Delete a User.
- [x] Implement an explicit toggle for opening and closing the user-management panel. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-13 Create a User, UC-14 Alter a User, UC-15 Delete a User.
- [x] Enforce UI safeguards so admins cannot delete themselves. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-15 Delete a User.

### Files
- [app/src/frontend/js/pages/home.js](app/src/frontend/js/pages/home.js)
- [app/src/frontend/js/services/apiClient.js](app/src/frontend/js/services/apiClient.js)
- [app/src/frontend/html/home.html](app/src/frontend/html/home.html)

## Phase 8 — Frontend Testing and Verification

### Objectives
- Validate the frontend flows and keep them aligned with the requirements.

### Tasks
- [ ] Verify the main article, login, and user-management flows manually or through automated checks. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-01 View Article List through UC-15 Delete a User.
- [x] Add or update frontend tests for API client behavior and storage utilities. Related requirements: [app/src/frontend/requirements.md](app/src/frontend/requirements.md) — UC-10 Log In, UC-09 Export Products as CSV.

### Files
- [tests/frontend/apiClient.test.mjs](tests/frontend/apiClient.test.mjs)
- [tests/frontend/storageUtils.test.js](tests/frontend/storageUtils.test.js)

## Implementation Notes

- The current backend already has the core persistence pieces for users, articles, and images.
- The main gap is wiring them together with a proper authentication and authorization layer.
- The plan should be updated as each task is completed.

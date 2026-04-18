# Backend Requirements

## Summary

Node.js + Express backend with JWT cookie auth, protected HTML pages, article CRUD (with images), and user/role management.

## Modules

- Entry: `src/backend/index.mjs`.
- Server bootstrap: `src/backend/server.mjs` (json/urlencoded parsers, static `src/frontend/css/`, static `src/frontend/js/`, `/templates -> src/frontend/html/templates/`).
- Routing composition: `src/backend/routes/routing.mjs`.
- Route domains: `src/backend/routes/authRoutes.mjs`, `src/backend/routes/articleRoutes.mjs`, `src/backend/routes/userRoutes.mjs`.
- Middleware: `src/backend/middleware/authMiddleware.mjs`.
- Persistence: `src/backend/persistence/userStorageService.mjs`, `src/backend/persistence/itemsStoreService.mjs`.
- Server class: `src/backend/server.mjs` (`AppServer`).
- Utilities: `src/backend/utils/authUtils.mjs`, `src/backend/utils/envUtils.mjs`, `src/backend/utils/tokenUtils.mjs`, `src/backend/utils/authCookieUtils.mjs`, `src/backend/utils/requestAuthUtils.mjs`, `src/backend/utils/httpResponseUtils.mjs`, `src/backend/utils/persistenceUtils.mjs`.
- Models: `src/backend/models/Article.mjs`, `src/backend/models/User.mjs`.

## Routes

- Auth/pages:
  - `POST /login`
  - `POST /api/logout`
  - `GET /api/auth-status`
  - `GET /login.html`
  - `GET /home.html`
  - `GET /`
  - `GET /{*path}` (protected fallback to `/home.html`)
- Articles:
  - `GET /api/articles`
  - `POST /api/articles/update`
  - `DELETE /api/articles/:id`
  - `POST /api/articles/images/upload`
  - `GET /api/articles/images?path=...`
- Users:
  - `GET /api/users`
  - `POST /api/users`
  - `PATCH /api/users/:id`
  - `PATCH /api/users/:id/password`

## Auth & Security

- Auth middleware:
  - `checkApiAuth` -> `401` JSON when unauthenticated.
  - `checkPageAuth` -> redirect `/login.html` when unauthenticated.
- State: JWT access/refresh cookies + `req.currentUser`.
- Roles: `admin`, `manager`, `user`.
  - `admin`: full user/role management.
  - `manager`: may manage `user` accounts + self; cannot manage admins.
  - Safeguards: cannot change another admin role; last admin cannot demote self.
- Passwords: bcrypt hashes only in `data/users.json`; legacy plaintext is migrated at startup.
- Bootstrap admin: if `ADMIN_USER` + `ADMIN_PASSWORD` are set and missing in store, create admin user at startup.
- Auth-sensitive responses must set:
  - `Cache-Control: no-store, no-cache, must-revalidate, private`
  - `Pragma: no-cache`
  - `Expires: 0`

## Data

- Articles file: `data/articles.json`.
- Users file: `data/users.json`.
- Images folder: `data/images/`.
- Storage paths can be overridden via environment variables:
  - `DATA_DIR` (base directory, default `./data`)
  - `USERS_FILE` (default `<DATA_DIR>/users.json`)
  - `ARTICLES_FILE` (default `<DATA_DIR>/articles.json`)
  - `IMAGES_DIR` (default `<DATA_DIR>/images`)
- Article images are stored as relative paths (for example `images/abc123.png`) and resolved with traversal protection.

## Run & Test

- Start: `npm run start` (or `node app.js`).
- Start with env file: `npm run start-dotenv`.
- Prepare isolated runtime test data from `scripts/testing/db.seed.json` (using `.env.debug`): `npm run testdata:prepare`.
- Start with debug/test data env: `npm run start:debug-data`.
- Backend tests:
  - `tests/backend/authService.test.mjs`
  - `tests/backend/userStorageService.test.mjs`
  - `tests/backend/itemsStoreService.test.mjs`

## Planning Backlog

- Missing endpoints (`GET /api/articles/:id`, etc.).
- `not-found` response for unknown `/api/*`.
- OpenAPI/JSON-schema service contract.
- Optional async queue for agent-triggered jobs (e.g., imports).

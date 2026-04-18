# Frontend Requirements

## Summary

Static frontend (HTML/CSS + custom elements + page modules) for authenticated article management, image handling, and role-aware user management.

## Modules

- Pages: `src/frontend/html/home.html`, `src/frontend/html/login.html`, templates in `src/frontend/html/templates/`.
- Styles: `src/frontend/css/styles.css`.
- Page entry scripts: `src/frontend/js/pages/login.js`, `src/frontend/js/pages/hom.js`.
- Components: `src/frontend/js/components/form-component.js`, `src/frontend/js/components/sidebar-component.js`, `src/frontend/js/components/image-presenter-component.js`, `src/frontend/js/components/user-management-component.js`.
- API wrapper: `src/frontend/js/services/apiClient.js`.
- Utility: `src/frontend/js/utils/templateloader.js`.
- Frontend tests: `tests/frontend/` (Node/Jest, no browser runtime).

## Functional Behavior

- Auth-aware navigation:
  - `login.js` submits credentials.
  - `hom.js` revalidates via `/api/auth-status`.
  - On `401`, UI redirects to `/login.html`.
  - `pageshow` handling re-checks auth state.
- Article workflow:
  - Sidebar shows article list (single-row select + delete interaction), current user, logout.
  - Form maps UI fields to article DTO.
  - Create/update uses `/api/articles/update`.
  - Delete uses `DELETE /api/articles/:id` with confirmation.
- Image workflow:
  - Existing + pending image entries managed in form.
  - Local files upload only on submit (`/api/articles/images/upload`).
  - Viewer supports overlay, next/previous, swipe, close.
  - Image fetching uses `/api/articles/images?path=...`.
- User management:
  - Enabled for `admin`/`manager` with role-aware UI constraints.
  - Uses `/api/users`, `/api/users/:id`, `/api/users/:id/password`.

## API Client Surface

- Auth/item basics: `login`, `logout`, `getAuthStatus`, `getItems`, `updateItem`, `deleteItem`.
- User APIs: `getUsers`, `createUser`, `updateUserRole`, `updateUserPassword`.
- Image APIs: `uploadArticleImage`, `getArticleImageBlob`.

## Testability Notes (Jest-only)

- Good fit now: `src/frontend/js/services/apiClient.js` via mocked `fetch` and `window.location`.
- DOM-bound (limited without jsdom/browser): template loader, custom elements, page bootstrap wiring.
- Low-impact future improvements:
  - extract pure form/article mapping helpers,
  - extract selection/delete decision logic,
  - isolate URL/normalization helpers in API client,
  - wrap storage APIs for easy mocks.

## Planning & Next Iterations

- Agent priority topics:
  1. login/home navigation lifecycle,
  2. CRUD mapping to frontend model,
  3. `selectedArticle`/`editedArticle` state handling,
  4. API error/404 handling,
  5. lock/edit user stories.
- Next iterations:
  - fuzzy search in `sidebar-component`,
  - dedicated article detail/edit view,
  - component tests with jsdom/Playwright,
  - further rendering decoupling.

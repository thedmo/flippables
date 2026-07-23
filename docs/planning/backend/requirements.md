# Backend Requirements

## Summary

The backend is a Node.js + Express service that manages articles, images, and users through JSON files on disk. The current implementation already supports article CRUD, image upload/download, and a user storage layer with password hashing and admin bootstrap. The requirements below reflect the current codebase and the newly extended authentication and user-management expectations.

## Current State Assessment

The current backend implementation already provides the following capabilities:

- File-based persistence for articles and users.
- Article endpoints for listing, creating/updating, and deleting entries.
- Image upload and image retrieval endpoints with path validation.
- A user persistence service with password hashing, role normalization, and admin initialization.
- Placeholder login routes and no enforced authentication middleware yet.

This means the backend requirements should be updated to treat authentication as a first-class feature, while keeping the existing persistence and article-management behavior intact.

## Scope

The backend shall provide:

- user authentication and session handling,
- administrative user creation and modification,
- article management with metadata and image associations,
- image upload and delivery,
- persistent storage initialization and data normalization.

## Functional Requirements

### Authentication and Session Management
- The backend shall expose a login endpoint that accepts a username and password.
- The backend shall validate credentials against the persisted user store.
- The backend shall reject invalid or missing credentials with an appropriate error response.
- The backend shall expose a logout endpoint that clears the current user session.
- The backend shall provide a mechanism for checking whether the current client is authenticated.
- The backend shall protect sensitive endpoints so that unauthenticated requests are denied.
- The backend shall support a first administrator account that can be initialized from environment variables.
- The backend shall require the first administrator to change the default password after first login.

### User Management
- The backend shall store users in a JSON file with fields for id, username, password, role, and refresh token.
- The backend shall hash passwords before persistence.
- The backend shall migrate existing plaintext passwords to hashed format during initialization.
- The backend shall normalize user records so invalid or missing values are replaced with defaults.
- The backend shall support creating users with a username, password, and role.
- The backend shall support listing users in a safe form that excludes sensitive password data.
- The backend shall support changing a user password.
- The backend shall support changing a user role.
- The backend shall enforce administrative safeguards so that an admin cannot delete their own account.
- The backend shall ensure that at least one administrator exists after initialization.

### Article Management
- The backend shall return all stored articles through a list endpoint.
- The backend shall allow creating or updating an article entry.
- The backend shall allow deleting an article by id.
- Each article shall be stored with a user association, descriptive fields, pricing fields, image references, and a status value.
- The backend shall persist article changes to disk immediately.

### Image Handling
- The backend shall accept image uploads for articles.
- The backend shall store uploaded images in a dedicated images directory.
- The backend shall generate a unique image filename and return a relative storage path.
- The backend shall serve images through a dedicated endpoint.
- The backend shall prevent path traversal and reject invalid image paths.
- The backend shall remove associated images when an article is deleted.

### Storage Initialization and Data Integrity
- The backend shall create the users and articles files if they do not exist.
- The backend shall create the images directory if it does not exist.
- The backend shall honor configurable storage paths from environment variables.
- The backend shall use environment-based admin bootstrap when configured.
- The backend shall preserve existing data while normalizing missing fields and invalid values.

## Backend API Use Cases

### UC-01: Initialize Backend Storage
Primary Actor: System

Goal: Prepare the backend for use.

Steps:
1. The backend starts.
2. The system ensures that the users file, articles file, and images directory exist.
3. The system migrates plaintext passwords if needed.
4. The system normalizes stored user records.
5. The system creates an admin account from environment configuration when provided.

### UC-02: Authenticate User Login
Primary Actor: User

Goal: Establish an authenticated session.

Steps:
1. The client sends a login request with a username and password.
2. The backend looks up the user in the persisted user store.
3. The backend verifies the supplied password against the stored hash.
4. If valid, the backend creates or updates the session state for the user.
5. If invalid, the backend returns an authentication error.

### UC-03: Log Out User
Primary Actor: User

Goal: End the current session.

Steps:
1. The client sends a logout request.
2. The backend invalidates the session state.
3. The backend responds with a successful logout result.

### UC-04: Check Authentication State
Primary Actor: Client

Goal: Determine whether the current request is authenticated.

Steps:
1. The client sends a request to an auth-status endpoint.
2. The backend inspects the current session or token state.
3. The backend returns the authenticated user identity or an unauthenticated result.

### UC-05: Create a User Account
Primary Actor: Admin

Goal: Add a new user.

Steps:
1. The admin submits a create-user request with username, password, and role.
2. The backend validates the input.
3. The backend checks that the username does not already exist.
4. The backend hashes the password and persists the user.
5. The backend returns the created user without exposing the password.

### UC-06: Update User Password
Primary Actor: Admin or Self

Goal: Change a user password.

Steps:
1. The client submits a password change request for a specific user.
2. The backend validates the new password.
3. The backend hashes the new password and updates the persisted record.
4. The backend confirms the change.

### UC-07: Update User Role
Primary Actor: Admin

Goal: Change the role of an existing user.

Steps:
1. The admin submits a role change request.
2. The backend validates that the requested role is allowed.
3. The backend updates the stored role for the target user.
4. The backend returns the updated user record.

### UC-08: Delete a User
Primary Actor: Admin

Goal: Remove an existing user account.

Steps:
1. The admin submits a delete request for a user.
2. The backend prevents deletion of the current admin account when it would violate the safeguard.
3. The backend removes the user from storage.
4. The backend confirms the deletion.

### UC-09: List Articles
Primary Actor: User

Goal: Retrieve all available articles.

Steps:
1. The client requests the article list.
2. The backend reads the persisted article records.
3. The backend returns the article list as JSON.

### UC-10: Create or Update an Article
Primary Actor: User

Goal: Persist a new or modified article.

Steps:
1. The client submits article data.
2. The backend validates the request payload.
3. The backend creates or replaces the article record.
4. The backend stores the article and its image references.
5. The backend confirms success.

### UC-11: Delete an Article
Primary Actor: User

Goal: Remove an article from storage.

Steps:
1. The client submits a delete request for an article id.
2. The backend removes the article from the article store.
3. The backend deletes associated images if they are no longer referenced.
4. The backend confirms deletion.

### UC-12: Upload an Article Image
Primary Actor: User

Goal: Store an image for an article.

Steps:
1. The client sends an image upload request with file metadata and binary content.
2. The backend validates the image payload.
3. The backend writes the file to the images directory.
4. The backend returns the relative image path.

### UC-13: Retrieve an Article Image
Primary Actor: User

Goal: Serve an uploaded image.

Steps:
1. The client requests an image by relative path.
2. The backend validates the path and prevents traversal.
3. The backend serves the image file if valid.
4. The backend returns a not-found or bad-request error for invalid requests.

## Notes and Assumptions

- The current backend is file-based and does not yet fully implement the authentication flow described in the newer vision.
- The requirements above define the intended behavior for authentication, user management, and protected access.
- The article model and persistence layer already provide a foundation for implementing the new functionality without changing the storage approach.

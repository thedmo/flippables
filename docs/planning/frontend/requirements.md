# Frontend Requirements

## Summary

This document defines the functional requirements and use cases for the article management interface described in the extended vision. The goal is to provide a simple list-based experience for managing products, while also supporting authentication and administrative user management.

## Scope

The system shall provide a single-page article overview where all stored articles are displayed as entries in a vertical list. Each entry can be expanded to show full article details. Users can create new articles, attach images, and manage existing items. In addition, the system shall support user login and logout, and allow administrators to manage user accounts.

## Actors

- User: A person who can log in, view products, and manage articles.
- Admin: The initial administrator who can set the initial password and manage other users.

## Functional Requirements

### Authentication and Session
- The system shall provide a login flow for users.
- The system shall provide a logout action for authenticated users.
- The first user in the system shall be an administrator.
- The first administrator shall be required to set a password upon first login.
- The default initial password shall be "FlipThisPassword" until changed.

### Article List
- The system shall display all stored articles in a list arranged vertically.
- Each article entry shall show either:
  - a preview image when an image has been uploaded for the article, or
  - the article title when no image is available.
- The list shall include a button to create a new article.
- All products shall be accessible to all authenticated users.

### Create Article
- When the user selects the "add new article" action, the system shall display a form overlay above the list.
- The form shall include the following fields:
  - Title
  - Description
  - Starting price
  - Direct price
  - Selling price
- The form shall allow the user to upload one or more images.
- The form shall show a list of uploaded images for the current draft article.
- Each uploaded image in the draft list shall provide a delete action.
- The form shall provide actions to save the article or abort the operation.

### View Article Details
- When the user selects an article from the list, the system shall expand that article to reveal its full stored information.
- The expanded view shall display the article data entered during creation, including title, description, prices, and any associated images.

### Mark Article as Sold
- Each article entry shall include a checkbox indicating whether the article has already been sold.
- The system shall allow the user to toggle the sold state.

### Delete Article
- Each article entry shall include a delete action.
- When the user deletes an article, the system shall remove the article from the list and delete its associated images.

### Export Products
- The user interface shall provide a button for exporting a CSV-formatted list of all available products.
- The exported CSV shall contain the products available to the current user.

### User Management
- Administrators shall be able to create new users.
- Administrators shall be able to alter existing user information.
- Administrators shall be able to delete users.
- Administrators shall not be able to delete themselves.

## Use Cases

### UC-01: View Article List
Primary Actor: User

Goal: Review all existing articles.

Steps:
1. The user opens the article overview page.
2. The system loads all stored articles.
3. The system displays them in a vertical list.
4. Each entry shows an image preview when available, otherwise the title.

### UC-02: Open Article Creation Form
Primary Actor: User

Goal: Create a new article entry.

Steps:
1. The user clicks the "add new article" button.
2. The system displays a form overlay on top of the existing list.
3. The form shows the required fields for article data entry.

### UC-03: Enter Article Details
Primary Actor: User

Goal: Provide the information required for a new article.

Steps:
1. The user enters the title, description, and pricing values.
2. The user optionally uploads one or more images.
3. The system displays uploaded images in the draft image list.
4. The user can remove any uploaded image before saving.

### UC-04: Save a New Article
Primary Actor: User

Goal: Store a newly created article.

Steps:
1. The user completes the form.
2. The user clicks the save button.
3. The system stores the article and associated images.
4. The system returns to the article list and shows the new entry.

### UC-05: Abort Article Creation
Primary Actor: User

Goal: Cancel the creation of a new article.

Steps:
1. The user opens the article creation form.
2. The user clicks the abort button.
3. The system closes the form without saving any changes.

### UC-06: Expand Article Details
Primary Actor: User

Goal: View all information for a specific article.

Steps:
1. The user clicks an article entry.
2. The system expands the entry to reveal its full details.
3. The user can inspect the stored information.

### UC-07: Update Sold State
Primary Actor: User

Goal: Mark whether an article has already been sold.

Steps:
1. The user views an article entry.
2. The user toggles the sold checkbox.
3. The system updates the article state.

### UC-08: Delete an Article
Primary Actor: User

Goal: Remove an article from the system.

Steps:
1. The user selects the delete action for an article.
2. The system removes the article from storage.
3. The system deletes any associated images.
4. The article disappears from the list.

### UC-09: Export Products as CSV
Primary Actor: User

Goal: Download a CSV list of available products.

Steps:
1. The user clicks the export CSV button.
2. The system generates a CSV file containing all products available to the user.
3. The user downloads the file.

### UC-10: Log In
Primary Actor: User

Goal: Access the application with a user account.

Steps:
1. The user opens the application.
2. The user enters login credentials.
3. The system authenticates the user and shows the main interface.

### UC-11: Log Out
Primary Actor: User

Goal: End the current session.

Steps:
1. The user selects the logout action.
2. The system ends the active session.
3. The user is returned to the login state.

### UC-12: Set Initial Administrator Password
Primary Actor: Admin

Goal: Secure the first administrator account.

Steps:
1. The first administrator logs in with the default password.
2. The system prompts the administrator to set a new password.
3. The administrator enters and confirms the new password.
4. The system stores the new password.

### UC-13: Create a User
Primary Actor: Admin

Goal: Add a new user account.

Steps:
1. The administrator opens the user management area.
2. The administrator enters the required user information.
3. The administrator saves the new user.
4. The system creates the account and makes it available for login.

### UC-14: Alter a User
Primary Actor: Admin

Goal: Change user account details.

Steps:
1. The administrator selects an existing user.
2. The administrator updates the relevant user information.
3. The administrator saves the changes.
4. The system updates the user record.

### UC-15: Delete a User
Primary Actor: Admin

Goal: Remove a user account.

Steps:
1. The administrator selects a user to remove.
2. The administrator confirms the deletion.
3. The system removes the user account.
4. The system prevents the administrator from deleting their own account.

## Notes and Assumptions
- The requirements assume that article data is persisted in storage and that uploaded images are managed alongside the article entry.
- The design is centered on a simple, direct, list-based user experience.
- Authentication and user-management behavior are treated as core requirements because they are explicitly part of the extended vision.

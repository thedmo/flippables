# ui vision

One pager

all articles that are stored in the database, are visible in sections on top of each other.

on top is a button for adding a new article

clicking on this button shows a form, that enables a user to create a new entry.
the form is on top of all other items.

form consists of:
 - Title
 - Description
 - starting price
 - direct price
 - selling price
 - button for uploading images
 - list with images for this article (images have a button for deleting them again)
 - button for storing the item
 - button for aborting operation

If items in List have an image uploaded, it is shown as a preview  in the entry, otherwise, the title is shown.

Articles, that are stored, show their title in the list and an image, if one was uploiaded for it. 

When an article is clicked on, it is expanded and shows all information stored for it (data from the form).
Also, an article constains a checkbox, das indicates, if the article was already sold or not and it has a button, that enbables for deleting it.
deleting an item causes the item to be removed from the data (also its images)

The ui contains a button that allows for exporting a csv formatted list with all products available to the user.

All products are accessible to all users.

# User Management

User should be able to login and logout.
First user is an Admin which has to set a password upon first login (default password is 'FlipThisPassword').
Admins can create new, alter or delete users (not himself).

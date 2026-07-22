onDomLoaded = () => {
  addNewItemButton = document.getElementById("addNewItemButton");
  addNewItemButton.addEventListener("click", (event) => {
    newItemForm = document.getElementById("newItemForm");
    newItemForm.hidden = false;
  });

  addNewItemButton = document.getElementById("resetButton");
  addNewItemButton.addEventListener("click", (event) => {
    newItemForm = document.getElementById("newItemForm");
    newItemForm.hidden = true;
  });
};

document.addEventListener("DOMContentLoaded", (event) => {
  onDomLoaded();
});

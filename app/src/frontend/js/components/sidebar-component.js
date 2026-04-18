import { getList, storeItemInList } from "../services/localStorageUtils.js";

class SidebarComponent extends HTMLElement {
  constructor() {
    super();
    this.currentUser = "unknown";
  }

  connectedCallback() {
    this.renderArticles([]);
  }

  setCurrentUser(username) {
    this.currentUser = username || "unknown";
    const userNameField = this.querySelector(".sidebarCurrentUser");

    if (userNameField) {
      userNameField.textContent = this.currentUser;
    }
  }

  getListEntry(articleObj) {
    const articleJson = JSON.stringify(articleObj);
    const rowButton = document.createElement("button");
    rowButton.type = "button";
    rowButton.classList.add("articleRowButton");
    rowButton.dataset.article = articleJson;

    const labelSection = document.createElement("span");
    labelSection.classList.add("articleRowLabel");
    labelSection.textContent = articleObj._name;
    rowButton.appendChild(labelSection);

    const deleteSection = document.createElement("span");
    deleteSection.classList.add("articleRowDelete");
    deleteSection.dataset.action = "delete";
    deleteSection.textContent = "x";
    rowButton.appendChild(deleteSection);

    return rowButton;
  }

  updateSearchList() {
    const dataList = document.getElementById("searchTermsList");
    const searchTerms = getList("searchTerms");

    if (!dataList) return;

    dataList.innerHTML = "";
    searchTerms.forEach((entry) => {
      const newOption = document.createElement("option");
      newOption.value = entry;
      dataList.appendChild(newOption);
    });
  }

  renderSearchBar() {
    const searchForm = document.createElement("form");
    const searchField = document.createElement("input");
    searchField.id = "searchInput";
    searchField.type = "search";
    searchField.setAttribute("list", "searchTermsList");
    searchForm.appendChild(searchField);

    const searchTermsList = document.createElement("datalist");
    searchTermsList.id = "searchTermsList";
    searchForm.appendChild(searchTermsList);

    const searchButton = document.createElement("button");
    searchButton.textContent = "?";
    searchForm.appendChild(searchButton);

    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const searchInput = document.getElementById("searchInput");
      storeItemInList("searchTerms", searchInput.value);
      this.updateSearchList();
    });

    return searchForm;
  }

  renderArticles(articles) {
    this.innerHTML = "";

    const listContainer = document.createElement("div");
    listContainer.classList.add("sidebarList");

    const searchBar = this.renderSearchBar();
    listContainer.appendChild(searchBar);

    if (!articles.length) {
      listContainer.innerHTML = "<p>No items available.</p>";
    } else {
      for (const rawArticle of articles) {
        const listEntry = this.getListEntry(rawArticle);
        listContainer.appendChild(listEntry);
      }
    }

    const footerContainer = document.createElement("div");
    footerContainer.classList.add("sidebarFooter");

    const currentUserLabel = document.createElement("p");
    currentUserLabel.classList.add("sidebarUserLabel");
    currentUserLabel.textContent = "Logged in as:";

    const currentUserName = document.createElement("p");
    currentUserName.classList.add("sidebarCurrentUser");
    currentUserName.textContent = this.currentUser;

    const settingsButton = document.createElement("button");
    settingsButton.type = "button";
    settingsButton.classList.add("settingsButton");
    settingsButton.id = "settings-button";
    settingsButton.textContent = "Settings";

    const logoutButton = document.createElement("button");
    logoutButton.type = "button";
    logoutButton.classList.add("logoutButton");
    logoutButton.id = "logout-button";
    logoutButton.textContent = "Logout";

    footerContainer.appendChild(currentUserLabel);
    footerContainer.appendChild(currentUserName);
    footerContainer.appendChild(settingsButton);
    footerContainer.appendChild(logoutButton);

    this.appendChild(listContainer);
    this.appendChild(footerContainer);
    this.updateSearchList();
  }
}

customElements.define("sidebar-component", SidebarComponent);

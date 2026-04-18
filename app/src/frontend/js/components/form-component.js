import { getTemplate } from "../utils/templateloader.js";
import { updateItem, uploadArticleImage } from "../services/apiClient.js";
import "./image-presenter-component.js";

class FormComponent extends HTMLElement {
  formSubmitted = new Event("formSubmitted");

  constructor() {
    super();
    this.storedImagePaths = [];
    this.pendingImages = [];
  }

  getCombinedImageEntries() {
    const storedEntries = this.storedImagePaths.map((relativePath) => ({
      key: `stored:${relativePath}`,
      kind: "stored",
      name: relativePath.split("/").pop() || relativePath,
      relativePath,
    }));

    const pendingEntries = this.pendingImages.map((pendingImage) => ({
      key: `pending:${pendingImage.id}`,
      kind: "pending",
      name: pendingImage.file?.name || "image",
      id: pendingImage.id,
      file: pendingImage.file,
    }));

    return [...storedEntries, ...pendingEntries];
  }

  syncImagePresenterEntries() {
    const imagePresenter = this.querySelector("#imagePresenter");
    imagePresenter?.setEntries?.(this.getCombinedImageEntries());
  }

  renderImageList() {
    const imageList = this.querySelector("#imageList");
    if (!imageList) return;

    imageList.innerHTML = "";
    const entries = this.getCombinedImageEntries();

    if (!entries.length) {
      const emptyState = document.createElement("li");
      emptyState.classList.add("imageListEmpty");
      emptyState.textContent = "No images added.";
      imageList.appendChild(emptyState);
      return;
    }

    for (const entry of entries) {
      const listItem = document.createElement("li");
      listItem.classList.add("imageListItem");

      const openButton = document.createElement("button");
      openButton.type = "button";
      openButton.classList.add("imageEntryOpen");
      openButton.dataset.imageKey = entry.key;
      openButton.textContent = entry.name;

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.classList.add("imageEntryRemove");
      removeButton.dataset.imageKey = entry.key;
      removeButton.textContent = "x";

      listItem.appendChild(openButton);
      listItem.appendChild(removeButton);
      imageList.appendChild(listItem);
    }
  }

  removeImageEntryByKey(entryKey) {
    if (entryKey.startsWith("stored:")) {
      const relativePath = entryKey.slice("stored:".length);
      this.storedImagePaths = this.storedImagePaths.filter((path) => path !== relativePath);
    }

    if (entryKey.startsWith("pending:")) {
      const imageId = entryKey.slice("pending:".length);
      this.pendingImages = this.pendingImages.filter((image) => image.id !== imageId);
    }

    this.renderImageList();
    this.syncImagePresenterEntries();
  }

  async uploadPendingImages() {
    const uploadedPaths = [];

    for (const pendingImage of this.pendingImages) {
      const uploadResult = await uploadArticleImage(pendingImage.file);
      if (uploadResult?.relativePath) {
        uploadedPaths.push(uploadResult.relativePath);
      }
    }

    return uploadedPaths;
  }

  connectImageListeners() {
    const imageInput = this.querySelector("#imageInput");
    const imageList = this.querySelector("#imageList");
    const imagePresenter = this.querySelector("#imagePresenter");

    if (imageInput) {
      imageInput.addEventListener("change", (event) => {
        const selectedFiles = Array.from(event.target.files || []);

        for (const file of selectedFiles) {
          this.pendingImages.push({ id: crypto.randomUUID(), file });
        }

        event.target.value = "";
        this.renderImageList();
        this.syncImagePresenterEntries();
      });
    }

    if (imageList) {
      imageList.addEventListener("click", (event) => {
        const removeButton = event.target.closest(".imageEntryRemove");
        if (removeButton?.dataset?.imageKey) {
          this.removeImageEntryByKey(removeButton.dataset.imageKey);
          return;
        }

        const openButton = event.target.closest(".imageEntryOpen");
        if (openButton?.dataset?.imageKey) {
          imagePresenter?.openByKey?.(openButton.dataset.imageKey);
        }
      });
    }
  }

  connectItemDetailListeners() {
    const detailForm = this.querySelector("#article-detail-form");
    if (!detailForm) return;

    detailForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const uploadedImagePaths = await this.uploadPendingImages();
      this.storedImagePaths = [...this.storedImagePaths, ...uploadedImagePaths];
      this.pendingImages = [];
      this.syncImagePresenterEntries();

      const item = this.getItemDetails();
      item._imagePaths = this.storedImagePaths;

      await updateItem(item).then(() => {
        this.dispatchEvent(this.formSubmitted);
      });
    });

    detailForm.addEventListener("reset", (event) => {
      event.preventDefault();
      this.setItemDetails(null);
    });
  }

  async connectedCallback() {
    this.innerHTML = "";
    const formTemplate = await getTemplate("article-form-template");

    if (!formTemplate) return;

    const nodes = formTemplate.cloneNode(true);
    this.replaceChildren(nodes);

    this.connectImageListeners();
    this.connectItemDetailListeners();
    this.setItemDetails(null);
  }

  setItemDetails(article) {
    const titleElement = this.querySelector("#article-detail-form-title");
    titleElement.textContent = article?._name ?? "None selected x_0";

    this.storedImagePaths = Array.isArray(article?._imagePaths) ? [...article._imagePaths] : [];
    this.pendingImages = [];
    this.renderImageList();
    this.syncImagePresenterEntries();

    const userIdInputField = this.querySelector("#userIdInput");
    userIdInputField.value = article?._userId ?? crypto.randomUUID();

    const idInputField = this.querySelector("#itemIdInput");
    idInputField.value = article?._id ?? crypto.randomUUID();

    const nameInputField = this.querySelector("#nameInput");
    nameInputField.value = article?._name ?? "";

    const descriptionInputField = this.querySelector("#descriptionInput");
    descriptionInputField.value = article?._description ?? "";

    const initialPriceInputField = this.querySelector("#initialPriceInput");
    initialPriceInputField.value = article?._initialPrice ?? 0;

    const sellingPriceInputField = this.querySelector("#sellingPriceInput");
    sellingPriceInputField.value = article?._sellingPrice ?? 0;

    const instantBuyPriceInputField = this.querySelector("#instantBuyPriceInput");
    instantBuyPriceInputField.value = article?._instantBuyPrice ?? 0;
  }

  getItemDetails() {
    const item = {};

    const userIdInputField = this.querySelector("#userIdInput");
    item._userId = userIdInputField.value !== "" ? userIdInputField.value : crypto.randomUUID();

    const idInputField = this.querySelector("#itemIdInput");
    item._id = idInputField.value !== "" ? idInputField.value : crypto.randomUUID();

    const nameInputField = this.querySelector("#nameInput");
    item._name = nameInputField.value;

    const descriptionInputField = this.querySelector("#descriptionInput");
    item._description = descriptionInputField.value;

    const initialPriceInputField = this.querySelector("#initialPriceInput");
    item._initialPrice = initialPriceInputField.value;

    const sellingPriceInputField = this.querySelector("#sellingPriceInput");
    item._sellingPrice = sellingPriceInputField.value;

    const instantBuyPriceInputField = this.querySelector("#instantBuyPriceInput");
    item._instantBuyPrice = instantBuyPriceInputField.value;

    item._imagePaths = [...this.storedImagePaths];

    return item;
  }
}

customElements.define("form-component", FormComponent);

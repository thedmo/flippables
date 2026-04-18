import { getArticleImageBlob } from "../services/apiClient.js";
import { getTemplate } from "../utils/templateloader.js";

class ImagePresenterComponent extends HTMLElement {
  constructor() {
    super();
    this.entries = [];
    this.currentIndex = -1;
    this.touchStartX = null;
    this.imageUrlCache = new Map();
    this.ui = {};
  }

  async connectedCallback() {
    const template = await getTemplate("image-presenter-template");
    const nodes = template.cloneNode(true);
    this.append(nodes);
    this.cacheUIReferences();
    this.connectListeners();
  }

  cacheUIReferences() {
    this.ui.overlay = this.querySelector("#imageOverlay");
    this.ui.closeButton = this.querySelector("#imageOverlayClose");
    this.ui.prevButton = this.querySelector("#imagePrevButton");
    this.ui.nextButton = this.querySelector("#imageNextButton");
    this.ui.previewImage = this.querySelector("#imageOverlayPreview");
    this.ui.caption = this.querySelector("#imageOverlayCaption");
  }

  disconnectedCallback() {
    this.revokeAllCachedUrls();
  }

  revokeAllCachedUrls() {
    for (const imageUrl of this.imageUrlCache.values()) {
      URL.revokeObjectURL(imageUrl);
    }

    this.imageUrlCache.clear();
  }

  pruneCache() {
    const validKeys = new Set(this.entries.map((entry) => entry.key));

    for (const [cacheKey, objectUrl] of this.imageUrlCache.entries()) {
      if (validKeys.has(cacheKey)) {
        continue;
      }

      URL.revokeObjectURL(objectUrl);
      this.imageUrlCache.delete(cacheKey);
    }
  }

  setEntries(entries) {
    this.entries = Array.isArray(entries) ? [...entries] : [];
    this.pruneCache();

    if (this.entries.length === 0) {
      this.close();
      return;
    }

    if (this.currentIndex >= this.entries.length) {
      this.currentIndex = this.entries.length - 1;
    }
  }

  async openByKey(entryKey) {
    if (!this.ui.overlay) return;

    const selectedIndex = this.entries.findIndex((entry) => entry.key === entryKey);
    if (selectedIndex < 0) return;

    this.currentIndex = selectedIndex;
    this.ui.overlay.classList.remove("hidden");
    this.ui.overlay.setAttribute("aria-hidden", "false");

    await this.renderCurrentImage();
  }

  close() {
    if (!this.ui.overlay || !this.ui.previewImage) return;

    this.ui.overlay.classList.add("hidden");
    this.ui.overlay.setAttribute("aria-hidden", "true");
    this.ui.previewImage.removeAttribute("src");
    this.currentIndex = -1;
  }

  async navigate(direction) {
    if (this.entries.length <= 1 || this.currentIndex < 0) return;

    this.currentIndex = (this.currentIndex + direction + this.entries.length) % this.entries.length;
    await this.renderCurrentImage();
  }

  async resolveImageUrl(entry) {
    if (this.imageUrlCache.has(entry.key)) {
      return this.imageUrlCache.get(entry.key);
    }

    if (entry.kind === "pending") {
      const objectUrl = URL.createObjectURL(entry.file);
      this.imageUrlCache.set(entry.key, objectUrl);
      return objectUrl;
    }

    const imageBlob = await getArticleImageBlob(entry.relativePath);
    if (!imageBlob) {
      throw new Error("Could not load image");
    }

    const objectUrl = URL.createObjectURL(imageBlob);
    this.imageUrlCache.set(entry.key, objectUrl);
    return objectUrl;
  }

  async renderCurrentImage() {
    if (!this.ui.previewImage || !this.ui.caption || !this.ui.prevButton || !this.ui.nextButton) return;
    if (this.currentIndex < 0 || this.currentIndex >= this.entries.length) return;

    const entry = this.entries[this.currentIndex];

    try {
      const imageUrl = await this.resolveImageUrl(entry);
      this.ui.previewImage.src = imageUrl;
      this.ui.caption.textContent = `${entry.name} (${this.currentIndex + 1}/${this.entries.length})`;
      this.ui.prevButton.disabled = this.entries.length <= 1;
      this.ui.nextButton.disabled = this.entries.length <= 1;
    } catch {
      this.ui.caption.textContent = "Could not load image.";
    }
  }

  connectListeners() {
    if (this.ui.closeButton) {
      this.ui.closeButton.addEventListener("click", () => this.close());
    }

    if (this.ui.prevButton) {
      this.ui.prevButton.addEventListener("click", () => this.navigate(-1));
    }

    if (this.ui.nextButton) {
      this.ui.nextButton.addEventListener("click", () => this.navigate(1));
    }

    if (this.ui.previewImage) {
      this.ui.previewImage.addEventListener("touchstart", (event) => {
        this.touchStartX = event.changedTouches?.[0]?.clientX ?? null;
      });

      this.ui.previewImage.addEventListener("touchend", (event) => {
        const touchEndX = event.changedTouches?.[0]?.clientX;
        if (this.touchStartX === null || typeof touchEndX !== "number") return;

        const deltaX = touchEndX - this.touchStartX;
        this.touchStartX = null;

        if (Math.abs(deltaX) < 40) return;

        if (deltaX < 0) {
          this.navigate(1);
          return;
        }

        this.navigate(-1);
      });
    }
  }
}

customElements.define("image-presenter-component", ImagePresenterComponent);

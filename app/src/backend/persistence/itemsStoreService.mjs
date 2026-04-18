import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { getStorageFileUrls } from "../utils/envUtils.mjs";
import { ensureJsonArrayFile, readJsonArrayFile, writeJsonFile } from "../utils/persistenceUtils.mjs";

const defaultStorageUrls = getStorageFileUrls(process.env);

export const itemsUrl = defaultStorageUrls.itemsUrl;
export const imagesUrl = defaultStorageUrls.imagesUrl;

let activeItemsUrl = itemsUrl;
let activeImagesUrl = imagesUrl;

export const configureItemsStorage = (options = {}) => {
  activeItemsUrl = options.itemsUrl ?? activeItemsUrl;
  activeImagesUrl = options.imagesUrl ?? activeImagesUrl;
};

export const resetItemsStorageConfiguration = () => {
  activeItemsUrl = itemsUrl;
  activeImagesUrl = imagesUrl;
};

export const getImagesDirectoryPath = () => fileURLToPath(activeImagesUrl);

export const getDataDirectoryPath = () => path.dirname(fileURLToPath(activeItemsUrl));

export const getImageExtension = (fileName, contentType) => {
  const extensionByMimeType = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/svg+xml": ".svg",
    "image/bmp": ".bmp",
  };

  const mimeBasedExtension = extensionByMimeType[contentType];
  if (mimeBasedExtension) return mimeBasedExtension;

  const fileNameExtension = path.extname(fileName || "").toLowerCase();
  const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".bmp"]);

  return allowedExtensions.has(fileNameExtension) ? fileNameExtension : ".bin";
};

export const saveArticleImage = async (fileName, contentType, imageBuffer) => {
  await mkdir(getImagesDirectoryPath(), { recursive: true });

  const extension = getImageExtension(fileName, contentType);
  const generatedName = `${randomUUID()}${extension}`;
  const filePath = path.join(getImagesDirectoryPath(), generatedName);

  await writeFile(filePath, imageBuffer);

  return `images/${generatedName}`;
};

export const resolveImageRelativePath = (relativePath) => {
  if (typeof relativePath !== "string" || !relativePath.startsWith("images/")) {
    return null;
  }

  const normalizedRelativePath = path.normalize(relativePath).replace(/\\/g, "/");
  if (normalizedRelativePath.includes("..")) {
    return null;
  }

  const absolutePath = path.resolve(getDataDirectoryPath(), normalizedRelativePath);
  const imagesDirectoryPath = path.resolve(getImagesDirectoryPath());
  const relativeToImagesDirectory = path.relative(imagesDirectoryPath, absolutePath);

  if (relativeToImagesDirectory.startsWith("..") || path.isAbsolute(relativeToImagesDirectory)) {
    return null;
  }

  return absolutePath;
};

export const getAllItems = async () => {
  return readJsonArrayFile(activeItemsUrl, {
    contextLabel: "items",
    fallbackToEmptyArray: true,
  });
};

export const writeToDisk = async (items) => {
  await writeJsonFile(activeItemsUrl, items);
};

export const createArticle = async (newItem) => {
  const items = await getAllItems();

  const existingItemIndex = items.findIndex((item) => item._id === newItem._id);

  if (existingItemIndex >= 0) {
    items[existingItemIndex] = newItem;
  } else {
    items.push(newItem);
  }

  await writeToDisk(items);
};

export const deleteArticleById = async (articleId) => {
  if (!articleId) {
    return false;
  }

  const items = await getAllItems();
  const remainingItems = items.filter((item) => item?._id !== articleId);

  if (remainingItems.length === items.length) {
    return false;
  }

  await writeToDisk(remainingItems);
  return true;
};

/**
 * Clears all items from article list
 */
export const deleteAll = async () => {
  await writeToDisk([]);
};

export const ensureCreated = async () => {
  await mkdir(getImagesDirectoryPath(), { recursive: true });
  await ensureJsonArrayFile(activeItemsUrl);
};

await ensureCreated();

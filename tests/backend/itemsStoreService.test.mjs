import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as itemsStoreService from "../../app/src/backend/persistence/itemsStoreService.mjs";

function createServiceForFile(filePath) {
  const itemsUrl = pathToFileURL(filePath);
  const directoryUrl = pathToFileURL(`${path.dirname(filePath)}${path.sep}`);
  const imagesUrl = new URL("./images/", directoryUrl);

  itemsStoreService.resetItemsStorageConfiguration();
  itemsStoreService.configureItemsStorage({ itemsUrl, imagesUrl });
  return itemsStoreService;
}

describe("ItemsStorageService", () => {
  let tempDir;
  let itemsFilePath;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "items-storage-tests-"));
    itemsFilePath = path.join(tempDir, "articles.json");
  });

  afterEach(async () => {
    itemsStoreService.resetItemsStorageConfiguration();

    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  test("createArticle adds new article when id is unknown", async () => {
    const service = createServiceForFile(itemsFilePath);
    await writeFile(itemsFilePath, JSON.stringify([]), "utf8");

    await service.createArticle({ _id: "a1", _name: "First" });

    await expect(service.getAllItems()).resolves.toEqual([{ _id: "a1", _name: "First" }]);
  });

  test("createArticle updates existing article when id matches", async () => {
    const service = createServiceForFile(itemsFilePath);
    await writeFile(
      itemsFilePath,
      JSON.stringify([
        { _id: "a1", _name: "Old", _description: "before" },
        { _id: "a2", _name: "Keep" },
      ]),
      "utf8",
    );

    await service.createArticle({ _id: "a1", _name: "New", _description: "after" });

    await expect(service.getAllItems()).resolves.toEqual([
      { _id: "a1", _name: "New", _description: "after" },
      { _id: "a2", _name: "Keep" },
    ]);
  });

  test("deleteArticleById removes matching article and persists change", async () => {
    const service = createServiceForFile(itemsFilePath);
    await writeFile(
      itemsFilePath,
      JSON.stringify([
        { _id: "a1", _name: "Remove me" },
        { _id: "a2", _name: "Keep me" },
      ]),
      "utf8",
    );

    await expect(service.deleteArticleById("a1")).resolves.toBe(true);
    await expect(service.getAllItems()).resolves.toEqual([{ _id: "a2", _name: "Keep me" }]);
  });

  test("deleteArticleById returns false when id does not exist", async () => {
    const service = createServiceForFile(itemsFilePath);
    await writeFile(itemsFilePath, JSON.stringify([{ _id: "a1", _name: "Keep me" }]), "utf8");

    await expect(service.deleteArticleById("missing")).resolves.toBe(false);
    await expect(service.getAllItems()).resolves.toEqual([{ _id: "a1", _name: "Keep me" }]);
  });

  test("ensureCreated creates images directory", async () => {
    const service = createServiceForFile(itemsFilePath);

    await service.ensureCreated();

    const imageDirectoryStats = await stat(service.getImagesDirectoryPath());
    expect(imageDirectoryStats.isDirectory()).toBe(true);
  });

  test("saveArticleImage persists file and returns relative path", async () => {
    const service = createServiceForFile(itemsFilePath);
    await service.ensureCreated();

    const imageContent = Buffer.from("test-image-content", "utf8");
    const relativePath = await service.saveArticleImage("photo.png", "image/png", imageContent);

    expect(relativePath.startsWith("images/")).toBe(true);

    const absolutePath = service.resolveImageRelativePath(relativePath);
    const persistedContent = await readFile(absolutePath);
    expect(persistedContent.equals(imageContent)).toBe(true);
  });

  test("resolveImageRelativePath rejects traversal attempts", async () => {
    const service = createServiceForFile(itemsFilePath);

    expect(service.resolveImageRelativePath("../secrets.txt")).toBeNull();
    expect(service.resolveImageRelativePath("images/../../secrets.txt")).toBeNull();
  });
});

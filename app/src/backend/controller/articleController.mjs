import { unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import server from "../server.mjs";
import * as itemStorageService from "../persistence/itemsStoreService.mjs";
import { requireAuthenticatedUser } from "../utils/requestAuth.mjs";

const allowedStatuses = new Set(["available", "sold"]);

const normalizeNumber = (value) => {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue >= 0 ? numericValue : 0;
};

const normalizeImagePaths = (imagePaths = []) => {
  if (!Array.isArray(imagePaths)) {
    return [];
  }

  return imagePaths.filter((imagePath) => typeof imagePath === "string" && itemStorageService.resolveImageRelativePath(imagePath));
};

const toArticleRecord = (item, user) => {
  const articleId = typeof item?._id === "string" && item._id.trim() ? item._id.trim() : randomUUID();
  const ownerId =
    user?.role === "admin" && typeof item?._userId === "string" && item._userId.trim() ? item._userId.trim() : user.id;

  return {
    _id: articleId,
    _userId: ownerId,
    _name: typeof item?._name === "string" ? item._name.trim() : "",
    _description: typeof item?._description === "string" ? item._description.trim() : "",
    _imagePaths: normalizeImagePaths(item?._imagePaths),
    _initialPrice: normalizeNumber(item?._initialPrice),
    _instantBuyPrice: normalizeNumber(item?._instantBuyPrice),
    _sellingPrice: normalizeNumber(item?._sellingPrice),
    _status: allowedStatuses.has(item?._status) ? item._status : "available",
  };
};

const deleteUnusedImages = async (articleImagePaths, remainingArticles) => {
  const stillReferencedPaths = new Set(
    remainingArticles.flatMap((article) => (Array.isArray(article?._imagePaths) ? article._imagePaths : [])),
  );

  await Promise.all(
    articleImagePaths.map(async (relativePath) => {
      if (stillReferencedPaths.has(relativePath)) {
        return;
      }

      const absolutePath = itemStorageService.resolveImageRelativePath(relativePath);

      if (!absolutePath) {
        return;
      }

      try {
        await unlink(absolutePath);
      } catch {
        // Ignore missing files during cleanup.
      }
    }),
  );
};

server.get("/api/articles", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res);

  if (!user) {
    return;
  }

  try {
    const articles = await itemStorageService.getAllItems();
    res.json(Array.isArray(articles) ? articles : []);
  } catch (error) {
    res.status(500).json({ message: `could not load articles: ${error}` });
  }
});

server.post("/api/articles/images/upload", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res);

  if (!user) {
    return;
  }

  try {
    const { fileName, contentType, dataBase64 } = req.body ?? {};

    if (!fileName || !contentType || !dataBase64 || !String(contentType).startsWith("image/")) {
      res.status(400).json({ message: "invalid image payload" });
      return;
    }

    const imageBuffer = Buffer.from(String(dataBase64), "base64");
    const relativePath = await itemStorageService.saveArticleImage(fileName, contentType, imageBuffer);

    res.status(201).json({ relativePath });
  } catch {
    res.status(500).json({ message: "could not upload image" });
  }
});

server.get("/api/articles/images", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res);

  if (!user) {
    return;
  }

  try {
    const requestedPath = req.query.path;
    const absolutePath = itemStorageService.resolveImageRelativePath(requestedPath);

    if (!absolutePath) {
      res.status(400).json({ message: "invalid image path" });
      return;
    }

    res.set("Cache-Control", "private, max-age=3600");
    res.sendFile(absolutePath);
  } catch {
    res.status(404).json({ message: "image not found" });
  }
});

server.patch("/api/articles/update", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res);

  if (!user) {
    return;
  }

  try {
    const article = toArticleRecord(req.body, user);

    if (!article._name) {
      res.status(400).json({ message: "article name is required" });
      return;
    }

    await itemStorageService.createArticle(article);

    res.status(200).json(article);
  } catch {
    res.status(500).json({ message: "could not save article" });
  }
});

server.delete("/api/articles/all", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res, { requireAdmin: true });

  if (!user) {
    return;
  }

  const articles = await itemStorageService.getAllItems();
  const imagePaths = articles.flatMap((article) => (Array.isArray(article?._imagePaths) ? article._imagePaths : []));

  await itemStorageService.deleteAll();
  await deleteUnusedImages(imagePaths, []);
  res.status(200).json({ message: "everything is fine ._." });
});

server.delete("/api/articles/:id", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res);

  if (!user) {
    return;
  }

  try {
    const articleId = req.params?.id;

    if (!articleId) {
      res.status(400).json({ message: "article id is required" });
      return;
    }

    const articles = await itemStorageService.getAllItems();
    const articleToDelete = articles.find((article) => article?._id === articleId);

    if (!articleToDelete) {
      res.status(404).json({ message: "article not found" });
      return;
    }

    const deleted = await itemStorageService.deleteArticleById(articleId);

    if (!deleted) {
      res.status(404).json({ message: "article not found" });
      return;
    }

    const remainingArticles = articles.filter((article) => article?._id !== articleId);
    await deleteUnusedImages(Array.isArray(articleToDelete._imagePaths) ? articleToDelete._imagePaths : [], remainingArticles);

    res.status(204).send();
  } catch {
    res.status(500).json({ message: "could not delete article" });
  }
});

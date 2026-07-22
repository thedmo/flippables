import server from "../server.mjs";
import { Article } from "../models/Article.mjs";
import * as itemStorageService from "../persistence/itemsStoreService.mjs";

server.get("/api/articles", async (req, res) => {
  try {
    const articles = await itemStorageService.getAllItems();
    res.json(Array.isArray(articles) ? articles : []);
  } catch (error) {
    res.status(500).json({ message: `could not load articles: ${error}` });
  }
});

server.post("/api/articles/images/upload", async (req, res) => {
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
  try {
    const item = req.body;

    const article = new Article(item._name, item._id, item._userId, item._imagePaths);
    article._description = item._description;
    article._initialPrice = item._initialPrice;
    article._instantBuyPrice = item._instantBuyPrice;
    article._sellingPrice = item._sellingPrice;

    await itemStorageService.createArticle(article);

    res.status(200).send();
  } catch {
    res.status(500).json({ message: "could not save article" });
  }
});

server.delete("/api/articles/all", async (req, res) => {
  // todo: harden endpoint so only admin can execute it https://github.com/thedmo/HFU_26_JS_BenjaminHauser/issues/1

  await itemStorageService.deleteAll();
  res.status(200).json({ message: "everything is fine ._." });
});

server.delete("/api/articles/:id", async (req, res) => {
  try {
    const articleId = req.params?.id;

    if (!articleId) {
      res.status(400).json({ message: "article id is required" });
      return;
    }

    const deleted = await itemStorageService.deleteArticleById(articleId);

    if (!deleted) {
      res.status(404).json({ message: "article not found" });
      return;
    }

    res.status(204).send();
  } catch {
    res.status(500).json({ message: "could not delete article" });
  }
});

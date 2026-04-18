import server from "../server.mjs";
import { getMiddleware } from "../middleware/middlewareSetup.mjs";
import { Article } from "../models/Article.mjs";
import * as itemStorageService from "../persistence/itemsStoreService.mjs";

const { checkApiAuth, setNoStoreHeaders } = getMiddleware();

server.get("/api/articles", checkApiAuth, async (req, res) => {
  try {
    const articles = await itemStorageService.getAllItems();
    setNoStoreHeaders(res);
    res.json(Array.isArray(articles) ? articles : []);
  } catch (error) {
    setNoStoreHeaders(res);
    res.status(500).json({ message: `could not load articles: ${error}` });
  }
});

server.post("/api/articles/images/upload", checkApiAuth, async (req, res) => {
  try {
    const { fileName, contentType, dataBase64 } = req.body ?? {};

    if (!fileName || !contentType || !dataBase64 || !String(contentType).startsWith("image/")) {
      setNoStoreHeaders(res);
      res.status(400).json({ message: "invalid image payload" });
      return;
    }

    const imageBuffer = Buffer.from(String(dataBase64), "base64");
    const relativePath = await itemStorageService.saveArticleImage(fileName, contentType, imageBuffer);

    setNoStoreHeaders(res);
    res.status(201).json({ relativePath });
  } catch {
    setNoStoreHeaders(res);
    res.status(500).json({ message: "could not upload image" });
  }
});

server.get("/api/articles/images", checkApiAuth, async (req, res) => {
  try {
    const requestedPath = req.query.path;
    const absolutePath = itemStorageService.resolveImageRelativePath(requestedPath);

    if (!absolutePath) {
      setNoStoreHeaders(res);
      res.status(400).json({ message: "invalid image path" });
      return;
    }

    res.set("Cache-Control", "private, max-age=3600");
    res.sendFile(absolutePath);
  } catch {
    setNoStoreHeaders(res);
    res.status(404).json({ message: "image not found" });
  }
});

server.patch("/api/articles/update", checkApiAuth, async (req, res) => {
  try {
    const item = req.body;

    const article = new Article(item._name, item._id, item._userId, item._imagePaths);
    article._description = item._description;
    article._initialPrice = item._initialPrice;
    article._instantBuyPrice = item._instantBuyPrice;
    article._sellingPrice = item._sellingPrice;

    await itemStorageService.createArticle(article);
    setNoStoreHeaders(res);
    res.status(200).send();
  } catch {
    setNoStoreHeaders(res);
    res.status(500).json({ message: "could not save article" });
  }
});

server.delete("/api/articles/all", checkApiAuth, async (req, res) => {
  // todo: harden endpoint so only admin can execute it https://github.com/thedmo/HFU_26_JS_BenjaminHauser/issues/1

  await itemStorageService.deleteAll();
  setNoStoreHeaders(res);
  res.status(200).json({ message: "everything is fine ._." });
});

server.delete("/api/articles/:id", checkApiAuth, async (req, res) => {
  try {
    const articleId = req.params?.id;

    if (!articleId) {
      setNoStoreHeaders(res);
      res.status(400).json({ message: "article id is required" });
      return;
    }

    const deleted = await itemStorageService.deleteArticleById(articleId);
    setNoStoreHeaders(res);

    if (!deleted) {
      res.status(404).json({ message: "article not found" });
      return;
    }

    res.status(204).send();
  } catch {
    setNoStoreHeaders(res);
    res.status(500).json({ message: "could not delete article" });
  }
});

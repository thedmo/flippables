import server from "./server.mjs";
import { getPort } from "./utils/envUtils.mjs";
import { setupMiddleware } from "./middleware/middlewareSetup.mjs";

// Setup middleware globally
setupMiddleware();

// Import route files with dynamic imports (must be after setupMiddleware)
await import("./routes/authApi.mjs");
await import("./routes/articleApi.mjs");
await import("./routes/userApi.mjs");
await import("./routes/navigation.mjs");

const portNum = getPort(process.env);

server.listen(portNum, () => {
  console.log(`flipping on port ${portNum}: http://localhost:${portNum}`);
});

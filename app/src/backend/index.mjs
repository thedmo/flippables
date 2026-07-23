import server from "./server.mjs";
import { getPort } from "./utils/envUtils.mjs";
await import("./controller/mainController.mjs");
await import("./controller/articleController.mjs");
await import("./controller/loginController.mjs");
await import("./controller/userController.mjs");

const portNum = getPort(process.env);

server.listen(portNum, () => {
  console.log(`flipping on port ${portNum}: http://localhost:${portNum}`);
});

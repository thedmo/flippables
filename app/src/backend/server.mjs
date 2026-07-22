import express from "express";

const server = express();

server.use(express.urlencoded({ extended: false, limit: "20mb" }));
server.use(express.json({ limit: "20mb" }));

server.use(express.static("src/frontend/css/"));
server.use(express.static("src/frontend/js/"));

export default server;

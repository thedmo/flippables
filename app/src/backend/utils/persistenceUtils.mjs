import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const parseJsonArray = (raw, contextLabel = "json") => {
  const parsed = JSON.parse(raw || "[]");

  if (!Array.isArray(parsed)) {
    throw new Error(`${contextLabel} json must be an array at root`);
  }

  return parsed;
};

export const readJsonArrayFile = async (fileUrl, { contextLabel = "json", fallbackToEmptyArray = false } = {}) => {
  let raw = "[]";

  try {
    raw = await readFile(fileUrl, "utf8");
  } catch (error) {
    if (fallbackToEmptyArray && error?.code === "ENOENT") {
      return [];
    }

    throw error;
  }

  return parseJsonArray(raw, contextLabel);
};

export const writeJsonFile = async (fileUrl, value, { trailingNewline = false } = {}) => {
  const serialized = JSON.stringify(value, null, 2);
  const output = trailingNewline ? `${serialized}\n` : serialized;
  await writeFile(fileUrl, output, "utf8");
};

export const ensureJsonArrayFile = async (fileUrl, { directoryUrl } = {}) => {
  try {
    const raw = await readFile(fileUrl, "utf8");

    if (!raw.trim()) {
      await writeFile(fileUrl, "[]\n", "utf8");
    }
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }

    if (directoryUrl) {
      await mkdir(directoryUrl, { recursive: true });
    } else {
      const directoryPath = path.dirname(fileURLToPath(fileUrl));
      await mkdir(directoryPath, { recursive: true });
    }

    await writeFile(fileUrl, "[]\n", "utf8");
  }
};

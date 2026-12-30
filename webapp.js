"use strict";

const fs = require("fs");
const path = require("path");

const AUTO_WEBAPP_PATHS = ["src/main/webapp", "WebContent"];

function isDirectory(folderPath) {
  try {
    return fs.statSync(folderPath).isDirectory();
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      return false;
    }
    throw error;
  }
}

function resolveWebappRoot(workspaceRoot, configuredPath) {
  const trimmedPath =
    typeof configuredPath === "string" ? configuredPath.trim() : "";

  if (trimmedPath) {
    return {
      root: path.resolve(workspaceRoot, trimmedPath),
      pathLabel: trimmedPath,
      isAuto: false
    };
  }

  for (const candidate of AUTO_WEBAPP_PATHS) {
    const root = path.resolve(workspaceRoot, candidate);
    if (isDirectory(root)) {
      return {
        root,
        pathLabel: candidate,
        isAuto: true
      };
    }
  }

  return null;
}

module.exports = {
  resolveWebappRoot
};

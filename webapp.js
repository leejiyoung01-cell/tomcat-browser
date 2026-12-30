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

function isWithinRoot(root, candidate) {
  const relativePath = path.relative(root, candidate);
  return (
    relativePath === "" ||
    (relativePath !== ".." &&
      !relativePath.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relativePath))
  );
}

function resolveWebappRoot(workspaceRoot, configuredPath) {
  const trimmedPath =
    typeof configuredPath === "string" ? configuredPath.trim() : "";

  if (trimmedPath) {
    if (path.isAbsolute(trimmedPath)) {
      return null;
    }

    const root = path.resolve(workspaceRoot, trimmedPath);
    if (!isWithinRoot(path.resolve(workspaceRoot), root) || !isDirectory(root)) {
      return null;
    }

    const pathLabel =
      path.relative(workspaceRoot, root).split(path.sep).join("/") || ".";
    return {
      root,
      pathLabel,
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

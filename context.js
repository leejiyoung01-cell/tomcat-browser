"use strict";

const fs = require("fs");
const path = require("path");

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EISDIR"].includes(error.code)) {
      return null;
    }
    throw error;
  }
}

function removeGradleComments(text) {
  let result = "";
  let quote = null;
  let blockCommentDepth = 0;
  let lineComment = false;

  for (let index = 0; index < text.length; index += 1) {
    const current = text[index];
    const next = text[index + 1];
    const tripleQuote = quote && text.slice(index, index + 3) === quote.repeat(3);

    if (lineComment) {
      if (current === "\n" || current === "\r") {
        lineComment = false;
        result += current;
      }
      continue;
    }

    if (blockCommentDepth > 0) {
      if (current === "/" && next === "*") {
        blockCommentDepth += 1;
        index += 1;
      } else if (current === "*" && next === "/") {
        blockCommentDepth -= 1;
        index += 1;
      }
      continue;
    }

    if (quote) {
      result += current;
      if (current === "\\") {
        result += next ?? "";
        index += 1;
      } else if (tripleQuote) {
        result += text.slice(index + 1, index + 3);
        index += 2;
        quote = null;
      } else if (current === quote) {
        quote = null;
      }
      continue;
    }

    if ((current === "'" || current === '"') && text.slice(index, index + 3) === current.repeat(3)) {
      quote = current;
      result += current.repeat(3);
      index += 2;
    } else if (current === "'" || current === '"') {
      quote = current;
      result += current;
    } else if (current === "/" && next === "/") {
      lineComment = true;
      index += 1;
    } else if (current === "/" && next === "*") {
      blockCommentDepth = 1;
      index += 1;
    } else {
      result += current;
    }
  }

  return result;
}

function firstMatch(text, pattern) {
  const match = text.match(pattern);
  return match?.[1]?.trim() || null;
}

function extractDirectChildText(xml, childName) {
  const tokenPattern = /<(?:(\/)([A-Za-z_][\w.-]*)|([A-Za-z_][\w.-]*))([^>]*)>/g;
  let depth = 0;
  let match;

  while ((match = tokenPattern.exec(xml))) {
    const isClosing = Boolean(match[1]);
    const tagName = match[2] ?? match[3];
    const attributes = match[4] ?? "";
    const isSelfClosing = /\/\s*$/.test(attributes);

    if (isClosing) {
      depth -= 1;
      continue;
    }

    if (depth === 0 && tagName === childName && !isSelfClosing) {
      const textStart = tokenPattern.lastIndex;
      const textEnd = xml.indexOf("<", textStart);
      return (textEnd === -1 ? xml.slice(textStart) : xml.slice(textStart, textEnd))
        .trim() || null;
    }

    if (!isSelfClosing) {
      depth += 1;
    }
  }

  return null;
}

function readMavenArtifactId(workspaceRoot) {
  const pom = readText(path.join(workspaceRoot, "pom.xml"));
  if (!pom) {
    return null;
  }

  const withoutComments = pom.replace(/<!--[\s\S]*?-->/g, "");
  const project = withoutComments.match(/<project\b[^>]*>([\s\S]*?)<\/project>/i);
  if (!project) {
    return null;
  }

  const projectBody = project[1].replace(
    /<parent\b[^>]*>[\s\S]*?<\/parent>/i,
    ""
  );
  return extractDirectChildText(projectBody, "artifactId");
}

function readGradleArchivesName(workspaceRoot) {
  const gradleFiles = ["build.gradle", "build.gradle.kts"];

  for (const fileName of gradleFiles) {
    const gradle = readText(path.join(workspaceRoot, fileName));
    if (!gradle) {
      continue;
    }

    const uncommentedGradle = removeGradleComments(gradle);
    const archivesName =
      firstMatch(
        uncommentedGradle,
        /archivesName\s*=\s*["']([^"']+)["']/
      ) ??
      firstMatch(
        uncommentedGradle,
        /archivesName\.set\s*\(\s*["']([^"']+)["']\s*\)/
      ) ??
      firstMatch(
        uncommentedGradle,
        /setArchivesName\s*\(\s*["']([^"']+)["']\s*\)/
      );
    if (archivesName) {
      return archivesName;
    }
  }

  return null;
}

function resolveContextPath(workspaceRoot, configuredPath, fallbackName) {
  const trimmedPath =
    typeof configuredPath === "string" ? configuredPath.trim() : "";
  if (trimmedPath) {
    return trimmedPath;
  }

  return (
    readMavenArtifactId(workspaceRoot) ??
    readGradleArchivesName(workspaceRoot) ??
    fallbackName
  );
}

module.exports = {
  resolveContextPath,
  removeGradleComments
};

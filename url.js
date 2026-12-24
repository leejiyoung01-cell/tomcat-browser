"use strict";

function normalizeUrlPart(value) {
  return value.replace(/^\/+|\/+$/g, "");
}

function buildTomcatUrl({ baseUrl, contextPath, relativePath }) {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/g, "");
  const normalizedContextPath = normalizeUrlPart(contextPath);
  const urlPath = relativePath
    .split(/[\\/]+/)
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");

  return normalizedContextPath
    ? `${normalizedBaseUrl}/${normalizedContextPath}/${urlPath}`
    : `${normalizedBaseUrl}/${urlPath}`;
}

module.exports = {
  buildTomcatUrl
};

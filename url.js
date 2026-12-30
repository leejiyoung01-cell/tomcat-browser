"use strict";

function normalizeUrlPart(value) {
  return value.replace(/^\/+|\/+$/g, "");
}

function encodeUrlPath(value) {
  return value
    .split(/[\\/]+/)
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
}

function normalizeBaseUrl(baseUrl) {
  let parsedUrl;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    const error = new TypeError(
      "Tomcat base URL must be a valid absolute URL."
    );
    error.code = "INVALID_BASE_URL";
    throw error;
  }

  if (
    !["http:", "https:"].includes(parsedUrl.protocol)
  ) {
    const error = new TypeError(
      "Tomcat base URL must use HTTP or HTTPS."
    );
    error.code = "INVALID_BASE_URL_PROTOCOL";
    throw error;
  }

  if (
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash
  ) {
    const error = new TypeError(
      "Tomcat base URL must use HTTP or HTTPS and cannot include credentials, a query, or a fragment."
    );
    error.code = "INVALID_BASE_URL_PARTS";
    throw error;
  }

  const basePath = parsedUrl.pathname.replace(/\/+$/g, "");
  return `${parsedUrl.origin}${basePath}`;
}

function buildTomcatUrl({ baseUrl, contextPath, relativePath }) {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
  const normalizedContextPath = encodeUrlPath(normalizeUrlPart(contextPath));
  const urlPath = encodeUrlPath(relativePath);

  return normalizedContextPath
    ? `${normalizedBaseUrl}/${normalizedContextPath}/${urlPath}`
    : `${normalizedBaseUrl}/${urlPath}`;
}

module.exports = {
  buildTomcatUrl
};

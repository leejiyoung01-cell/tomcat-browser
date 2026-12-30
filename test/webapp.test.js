"use strict";

const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { resolveWebappRoot } = require("../webapp");

const workspaceRoot = fs.mkdtempSync(
  path.join(os.tmpdir(), "tomcat-browser-webapp-")
);

try {
  fs.mkdirSync(path.join(workspaceRoot, "src", "main", "webapp"), {
    recursive: true
  });
  fs.mkdirSync(path.join(workspaceRoot, "WebContent"));
  fs.mkdirSync(path.join(workspaceRoot, "public"));

  const preferred = resolveWebappRoot(workspaceRoot, "");
  assert.equal(preferred.pathLabel, "src/main/webapp");
  assert.equal(preferred.root, path.join(workspaceRoot, "src", "main", "webapp"));

  fs.rmSync(path.join(workspaceRoot, "src"), {
    recursive: true,
    force: true
  });
  const fallback = resolveWebappRoot(workspaceRoot, "");
  assert.equal(fallback.pathLabel, "WebContent");
  assert.equal(fallback.root, path.join(workspaceRoot, "WebContent"));

  const custom = resolveWebappRoot(workspaceRoot, "public");
  assert.equal(custom.pathLabel, "public");
  assert.equal(custom.root, path.join(workspaceRoot, "public"));
  assert.equal(custom.isAuto, false);

  assert.equal(resolveWebappRoot(workspaceRoot, "missing"), null);
  assert.equal(resolveWebappRoot(workspaceRoot, "../outside"), null);
  assert.equal(resolveWebappRoot(workspaceRoot, path.join(workspaceRoot, "public")), null);

  fs.rmSync(path.join(workspaceRoot, "WebContent"), {
    recursive: true,
    force: true
  });
  assert.equal(resolveWebappRoot(workspaceRoot, ""), null);
} finally {
  fs.rmSync(workspaceRoot, { recursive: true, force: true });
}

console.log("webapp.test.js: all tests passed");

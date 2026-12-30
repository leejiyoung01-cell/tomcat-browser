"use strict";

const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { resolveContextPath } = require("../context");

const workspaceRoot = fs.mkdtempSync(
  path.join(os.tmpdir(), "tomcat-browser-context-")
);

try {
  fs.writeFileSync(
    path.join(workspaceRoot, "pom.xml"),
    `<project>
      <parent><artifactId>parent-app</artifactId></parent>
      <profiles>
        <profile><artifactId>profile-app</artifactId></profile>
      </profiles>
      <artifactId>maven-app</artifactId>
    </project>`
  );
  assert.equal(
    resolveContextPath(workspaceRoot, "", "workspace"),
    "maven-app"
  );
  assert.equal(
    resolveContextPath(workspaceRoot, "/custom/", "workspace"),
    "/custom/"
  );

  fs.rmSync(path.join(workspaceRoot, "pom.xml"));
  fs.writeFileSync(
    path.join(workspaceRoot, "build.gradle"),
    `// archivesName = "old-app"\nbase { archivesName = "gradle-app" }`
  );
  assert.equal(
    resolveContextPath(workspaceRoot, "", "workspace"),
    "gradle-app"
  );

  fs.writeFileSync(
    path.join(workspaceRoot, "build.gradle"),
    `/* archivesName = "old-app" */\nbase { archivesName = "gradle-app" }`
  );
  assert.equal(
    resolveContextPath(workspaceRoot, "", "workspace"),
    "gradle-app"
  );

  fs.writeFileSync(
    path.join(workspaceRoot, "build.gradle"),
    `// archivesName = "comment-only"\nbase { archivesName = "gradle-app" /* suffix */ }`
  );
  assert.equal(
    resolveContextPath(workspaceRoot, "", "workspace"),
    "gradle-app"
  );

  fs.writeFileSync(
    path.join(workspaceRoot, "build.gradle"),
    `// archivesName = "comment-only"`
  );
  assert.equal(
    resolveContextPath(workspaceRoot, "", "workspace"),
    "workspace"
  );

  fs.rmSync(path.join(workspaceRoot, "build.gradle"));
  fs.writeFileSync(
    path.join(workspaceRoot, "build.gradle.kts"),
    `archivesName.set("kotlin-gradle-app")`
  );
  assert.equal(
    resolveContextPath(workspaceRoot, "", "workspace"),
    "kotlin-gradle-app"
  );

  fs.rmSync(path.join(workspaceRoot, "build.gradle.kts"));
  assert.equal(
    resolveContextPath(workspaceRoot, "", "workspace"),
    "workspace"
  );
} finally {
  fs.rmSync(workspaceRoot, { recursive: true, force: true });
}

console.log("context.test.js: all tests passed");

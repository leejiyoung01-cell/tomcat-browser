"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { runTests } = require("@vscode/test-electron");

async function main() {
  const workspacePath = fs.mkdtempSync(
    path.join(os.tmpdir(), "tomcat-browser-integration-")
  );
  const webappPath = path.join(
    workspacePath,
    "src",
    "main",
    "webapp",
    "pages"
  );
  fs.mkdirSync(webappPath, { recursive: true });
  fs.writeFileSync(
    path.join(webappPath, "index.jsp"),
    "<html><body>Test</body></html>"
  );
  fs.writeFileSync(path.join(webappPath, "site.css"), "body {}");
  fs.writeFileSync(path.join(webappPath, "site.js"), "console.log('test');");
  fs.writeFileSync(
    path.join(webappPath, "page.html"),
    "<html><body>Test</body></html>"
  );

  try {
    await runTests({
      version: "1.80.2",
      extensionDevelopmentPath: path.resolve(__dirname, ".."),
      extensionTestsPath: path.resolve(__dirname, "suite", "index.js"),
      launchArgs: [workspacePath, "--disable-extensions"]
    });
  } finally {
    fs.rmSync(workspacePath, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

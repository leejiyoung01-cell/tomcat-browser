"use strict";

const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vscode = require("vscode");

async function run() {
  const extension = vscode.extensions.getExtension("local.tomcat-browser");
  assert.ok(extension);
  await extension.activate();
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  assert.ok(workspaceFolder);
  const jspUri = vscode.Uri.file(
    path.join(
      workspaceFolder.uri.fsPath,
      "src",
      "main",
      "webapp",
      "pages",
      "index.jsp"
    )
  );
  const cssUri = vscode.Uri.file(
    path.join(
      workspaceFolder.uri.fsPath,
      "src",
      "main",
      "webapp",
      "pages",
      "site.css"
    )
  );
  const jsUri = vscode.Uri.file(
    path.join(
      workspaceFolder.uri.fsPath,
      "src",
      "main",
      "webapp",
      "pages",
      "site.js"
    )
  );
  const htmlUri = vscode.Uri.file(
    path.join(
      workspaceFolder.uri.fsPath,
      "src",
      "main",
      "webapp",
      "pages",
      "page.html"
    )
  );

  const tests = [
    ["registers commands", async () => {
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes("tomcatBrowser.openCurrentPage"));
    assert.ok(commands.includes("tomcatBrowser.openCurrentPageExternal"));
    }],
    ["builds the current JSP URL", async () => {
    const config = vscode.workspace.getConfiguration("tomcatBrowser");
    await config.update("baseUrl", "http://localhost:8080", vscode.ConfigurationTarget.Workspace);
    await config.update("contextPath", "app", vscode.ConfigurationTarget.Workspace);
    await config.update("webappPath", "", vscode.ConfigurationTarget.Workspace);

    const document = await vscode.workspace.openTextDocument(jspUri);
    await vscode.window.showTextDocument(document);
    const page = extension.exports.getCurrentPageUrl(jspUri);
    assert.equal(page.url, "http://localhost:8080/app/pages/index.jsp");
    }],
    ["opens the current JSP in Simple Browser", async () => {
    const document = await vscode.workspace.openTextDocument(jspUri);
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand("tomcatBrowser.openCurrentPage");
    }],
    ["refreshes after saving JSP/CSS/JS/HTML resources", async () => {
    const originalExecuteCommand = vscode.commands.executeCommand;
    const simpleBrowserCalls = [];
    let onNextSimpleBrowserCall;
    vscode.commands.executeCommand = async function (command, ...args) {
      if (command === "simpleBrowser.show") {
        simpleBrowserCalls.push(args[0]);
        onNextSimpleBrowserCall?.();
        onNextSimpleBrowserCall = undefined;
        return;
      }
      return originalExecuteCommand.call(this, command, ...args);
    };

    try {
      const resources = [
        [jspUri, "<%-- integration --%>"],
        [cssUri, "/* integration */"],
        [jsUri, "// integration"],
        [htmlUri, "<!-- integration -->"]
      ];

      for (const [resourceUri, insertion] of resources) {
        const beforeOpen = simpleBrowserCalls.length;
        const jspDocument = await vscode.workspace.openTextDocument(jspUri);
        await vscode.window.showTextDocument(jspDocument);
        await vscode.commands.executeCommand("tomcatBrowser.openCurrentPage");
        assert.equal(simpleBrowserCalls.length, beforeOpen + 1);

        const document = await vscode.workspace.openTextDocument(resourceUri);
        const edit = new vscode.WorkspaceEdit();
        edit.insert(resourceUri, new vscode.Position(0, 0), insertion);
        await vscode.workspace.applyEdit(edit);

        let timeout;
        const refreshObserved = new Promise((resolve, reject) => {
          onNextSimpleBrowserCall = () => {
            clearTimeout(timeout);
            resolve();
          };
          timeout = setTimeout(() => {
            onNextSimpleBrowserCall = undefined;
            reject(new Error("Timed out waiting for Simple Browser refresh"));
          }, 2000);
        });

        await document.save();
        await refreshObserved;
        assert.equal(simpleBrowserCalls.length, beforeOpen + 2);
        assert.equal(simpleBrowserCalls.at(-1), simpleBrowserCalls[0]);
      }
    } finally {
      vscode.commands.executeCommand = originalExecuteCommand;
    }
    }]
  ];

  try {
    for (const [name, test] of tests) {
      await test();
      console.log(`PASS ${name}`);
    }
  } finally {
    fs.rmSync(path.join(workspaceFolder.uri.fsPath, "src"), {
      recursive: true,
      force: true
    });
  }
}

module.exports = {
  run
};

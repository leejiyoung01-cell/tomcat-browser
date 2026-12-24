"use strict";

const path = require("path");
const vscode = require("vscode");
const { buildTomcatUrl } = require("./url");

function activate(context) {
  const disposable = vscode.commands.registerCommand(
    "tomcatBrowser.openCurrentPage",
    async () => {
      const editor = vscode.window.activeTextEditor;

      if (!editor) {
        vscode.window.showErrorMessage("편집 중인 파일이 없습니다.");
        return;
      }

      const workspaceFolder =
        vscode.workspace.getWorkspaceFolder(editor.document.uri) ??
        vscode.workspace.workspaceFolders?.[0];

      if (!workspaceFolder) {
        vscode.window.showErrorMessage("워크스페이스를 먼저 열어야 합니다.");
        return;
      }

      const config = vscode.workspace.getConfiguration("tomcatBrowser");
      const configuredContextPath = config.get("contextPath", "");
      const contextPath =
        configuredContextPath.trim() || workspaceFolder.name;
      const webappPath = config.get("webappPath", "src/main/webapp");
      const webappRoot = path.resolve(workspaceFolder.uri.fsPath, webappPath);
      const filePath = editor.document.uri.fsPath;
      const relativePath = path.relative(webappRoot, filePath);

      if (
        relativePath === "" ||
        relativePath.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relativePath)
      ) {
        vscode.window.showErrorMessage(
          `현재 파일은 ${webappPath} 폴더 안에 있어야 합니다.`
        );
        return;
      }

      const url = buildTomcatUrl({
        baseUrl: config.get("baseUrl", "http://localhost:8080"),
        contextPath,
        relativePath
      });

      await vscode.commands.executeCommand("simpleBrowser.show", url);
    }
  );

  context.subscriptions.push(disposable);
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};

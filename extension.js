"use strict";

const path = require("path");
const vscode = require("vscode");
const { buildTomcatUrl } = require("./url");
const { resolveWebappRoot } = require("./webapp");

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
      const webapp = resolveWebappRoot(
        workspaceFolder.uri.fsPath,
        config.get("webappPath", "")
      );

      if (!webapp) {
        vscode.window.showErrorMessage(
          "웹 애플리케이션 폴더를 찾을 수 없습니다. src/main/webapp 또는 WebContent 폴더가 필요합니다."
        );
        return;
      }

      const webappPath = webapp.pathLabel;
      const webappRoot = webapp.root;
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

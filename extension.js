"use strict";

const path = require("path");
const vscode = require("vscode");
const { buildTomcatUrl } = require("./url");
const { resolveWebappRoot } = require("./webapp");

function getCurrentPageUrl(documentUri) {
  const editor = vscode.window.activeTextEditor;
  const uri = documentUri ?? editor?.document.uri;

  if (!uri) {
    vscode.window.showErrorMessage("편집 중인 파일이 없습니다.");
    return null;
  }

  const workspaceFolder =
    vscode.workspace.getWorkspaceFolder(uri) ??
    vscode.workspace.workspaceFolders?.[0];

  if (!workspaceFolder) {
    vscode.window.showErrorMessage("워크스페이스를 먼저 열어야 합니다.");
    return null;
  }

  const config = vscode.workspace.getConfiguration("tomcatBrowser");
  const configuredContextPath = config.get("contextPath", "");
  const contextPath = configuredContextPath.trim() || workspaceFolder.name;
  const webapp = resolveWebappRoot(
    workspaceFolder.uri.fsPath,
    config.get("webappPath", "")
  );

  if (!webapp) {
    vscode.window.showErrorMessage(
      "웹 애플리케이션 폴더를 찾을 수 없습니다. src/main/webapp 또는 WebContent 폴더가 필요합니다."
    );
    return null;
  }

  const webappPath = webapp.pathLabel;
  const webappRoot = webapp.root;
  const filePath = uri.fsPath;
  const relativePath = path.relative(webappRoot, filePath);

  if (
    relativePath === "" ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    vscode.window.showErrorMessage(
      `현재 파일은 ${webappPath} 폴더 안에 있어야 합니다.`
    );
    return null;
  }

  return buildTomcatUrl({
    baseUrl: config.get("baseUrl", "http://localhost:8080"),
    contextPath,
    relativePath
  });
}

function activate(context) {
  let lastSimpleBrowserUrl = null;
  let lastExternalBrowserUrl = null;

  const openInSimpleBrowser = vscode.commands.registerCommand(
    "tomcatBrowser.openCurrentPage",
    async () => {
      const url = getCurrentPageUrl();
      if (url) {
        await vscode.commands.executeCommand("simpleBrowser.show", url);
        lastSimpleBrowserUrl = url;
      }
    }
  );
  const openInExternalBrowser = vscode.commands.registerCommand(
    "tomcatBrowser.openCurrentPageExternal",
    async () => {
      const url = getCurrentPageUrl();
      if (!url) {
        return;
      }

      const opened = await vscode.env.openExternal(vscode.Uri.parse(url));
      if (!opened) {
        vscode.window.showErrorMessage(
          "외부 브라우저를 열지 못했습니다. 기본 브라우저 설정을 확인해 주세요."
        );
        return;
      }

      lastExternalBrowserUrl = url;
    }
  );

  const onDidSaveTextDocument = vscode.workspace.onDidSaveTextDocument(
    async (document) => {
      if (!/\.(?:jsp|css)$/i.test(document.uri.fsPath)) {
        return;
      }

      if (lastSimpleBrowserUrl) {
        try {
          await vscode.commands.executeCommand(
            "simpleBrowser.show",
            lastSimpleBrowserUrl
          );
        } catch (error) {
          vscode.window.showErrorMessage(
            `Simple Browser 자동 새로고침에 실패했습니다: ${error.message}`
          );
        }
      }

      if (lastExternalBrowserUrl) {
        try {
          const opened = await vscode.env.openExternal(
            vscode.Uri.parse(lastExternalBrowserUrl)
          );
          if (!opened) {
            vscode.window.showErrorMessage(
              "외부 브라우저 자동 새로고침에 실패했습니다. 기본 브라우저 설정을 확인해 주세요."
            );
          }
        } catch (error) {
          vscode.window.showErrorMessage(
            `외부 브라우저 자동 새로고침에 실패했습니다: ${error.message}`
          );
        }
      }
    }
  );

  context.subscriptions.push(
    openInSimpleBrowser,
    openInExternalBrowser,
    onDidSaveTextDocument
  );
}

function deactivate() {}

module.exports = {
  activate,
  deactivate
};

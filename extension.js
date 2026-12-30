"use strict";

const path = require("path");
const vscode = require("vscode");
const { buildTomcatUrl } = require("./url");
const { resolveWebappRoot } = require("./webapp");
const { resolveContextPath } = require("./context");

function toErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  if (
    error &&
    typeof error === "object" &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return String(error);
}

const isKorean = vscode.env.language.toLowerCase().startsWith("ko");
const messages = isKorean
  ? {
      noFile: "현재 편집 중인 파일이 없습니다.",
      notJsp: "현재 파일은 JSP 파일이 아닙니다.",
      noWorkspace: "먼저 워크스페이스 폴더를 열어 주세요.",
      noWebapp: "웹 애플리케이션 폴더를 찾을 수 없습니다. src/main/webapp 또는 WebContent 폴더가 필요합니다.",
      invalidBaseUrl: (code) => {
        if (code === "INVALID_BASE_URL") {
          return "tomcatBrowser.baseUrl 설정은 유효한 절대 URL이어야 합니다.";
        }
        if (code === "INVALID_BASE_URL_PROTOCOL") {
          return "tomcatBrowser.baseUrl 설정은 http:// 또는 https://로 시작해야 합니다.";
        }
        return "tomcatBrowser.baseUrl 설정에는 쿼리, 프래그먼트 또는 사용자 정보를 사용할 수 없습니다.";
      },
      outsideWebapp: (folder) => `현재 파일은 ${folder} 폴더 안에 있어야 합니다.`,
      simpleBrowserFailed: (error) => `Simple Browser를 열지 못했습니다: ${toErrorMessage(error)}`,
      externalBrowserFailed: "외부 브라우저를 열지 못했습니다. 기본 브라우저 설정을 확인해 주세요.",
      simpleBrowserRefreshFailed: (error) => `Simple Browser 자동 새로고침에 실패했습니다: ${toErrorMessage(error)}`,
      contextReadFailed: (error) => `Maven/Gradle 프로젝트 정보를 읽지 못했습니다: ${toErrorMessage(error)}`
    }
  : {
      noFile: "There is no active file to open.",
      notJsp: "The current file is not a JSP file.",
      noWorkspace: "Open a workspace folder first.",
      noWebapp: "Could not find the web application folder. Add src/main/webapp or WebContent.",
      invalidBaseUrl: (code) => {
        if (code === "INVALID_BASE_URL") {
          return "The tomcatBrowser.baseUrl setting must be a valid absolute URL.";
        }
        if (code === "INVALID_BASE_URL_PROTOCOL") {
          return "The tomcatBrowser.baseUrl setting must start with http:// or https://.";
        }
        return "The tomcatBrowser.baseUrl setting cannot contain a query, fragment, or credentials.";
      },
      outsideWebapp: (folder) => `The current file must be inside the ${folder} folder.`,
      simpleBrowserFailed: (error) => `Could not open Simple Browser: ${toErrorMessage(error)}`,
      externalBrowserFailed: "Could not open the external browser. Check your default browser settings.",
      simpleBrowserRefreshFailed: (error) => `Simple Browser refresh failed: ${toErrorMessage(error)}`,
      contextReadFailed: (error) => `Could not read Maven/Gradle project metadata: ${toErrorMessage(error)}`
    };

function getCurrentPageUrl(documentUri) {
  const editor = vscode.window.activeTextEditor;
  const uri = documentUri ?? editor?.document.uri;

  if (!uri) {
    vscode.window.showErrorMessage(messages.noFile);
    return null;
  }

  if (path.extname(uri.fsPath).toLowerCase() !== ".jsp") {
    vscode.window.showErrorMessage(messages.notJsp);
    return null;
  }

  const workspaceFolder =
    vscode.workspace.getWorkspaceFolder(uri) ??
    vscode.workspace.workspaceFolders?.[0];

  if (!workspaceFolder) {
    vscode.window.showErrorMessage(messages.noWorkspace);
    return null;
  }

  const config = vscode.workspace.getConfiguration("tomcatBrowser");
  const configuredContextPath = config.get("contextPath", "");
  let contextPath;
  try {
    contextPath = resolveContextPath(
      workspaceFolder.uri.fsPath,
      configuredContextPath,
      workspaceFolder.name
    );
  } catch (error) {
    vscode.window.showErrorMessage(messages.contextReadFailed(error));
    return null;
  }
  const webapp = resolveWebappRoot(
    workspaceFolder.uri.fsPath,
    config.get("webappPath", "")
  );

  if (!webapp) {
    vscode.window.showErrorMessage(messages.noWebapp);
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
    vscode.window.showErrorMessage(messages.outsideWebapp(webappPath));
    return null;
  }

  try {
    return {
      url: buildTomcatUrl({
        baseUrl: config.get("baseUrl", "http://localhost:8080"),
        contextPath,
        relativePath
      }),
      webappRoot
    };
  } catch (error) {
    vscode.window.showErrorMessage(
      messages.invalidBaseUrl(error.code)
    );
    return null;
  }
}

function activate(context) {
  let lastSimpleBrowserUrl = null;
  let lastSimpleBrowserWebappRoot = null;

  const openInSimpleBrowser = vscode.commands.registerCommand(
    "tomcatBrowser.openCurrentPage",
    async () => {
      const page = getCurrentPageUrl();
      if (page) {
        try {
          await vscode.commands.executeCommand("simpleBrowser.show", page.url);
          lastSimpleBrowserUrl = page.url;
          lastSimpleBrowserWebappRoot = page.webappRoot;
        } catch (error) {
          vscode.window.showErrorMessage(messages.simpleBrowserFailed(error));
        }
      }
    }
  );
  const openInExternalBrowser = vscode.commands.registerCommand(
    "tomcatBrowser.openCurrentPageExternal",
    async () => {
      const page = getCurrentPageUrl();
      if (!page) {
        return;
      }

      try {
        const opened = await vscode.env.openExternal(
          vscode.Uri.parse(page.url)
        );
        if (opened) {
          return;
        }
      } catch (error) {
        vscode.window.showErrorMessage(
          `${messages.externalBrowserFailed} ${toErrorMessage(error)}`
        );
        return;
      }

      vscode.window.showErrorMessage(messages.externalBrowserFailed);
    }
  );

  const onDidSaveTextDocument = vscode.workspace.onDidSaveTextDocument(
    async (document) => {
      const savedPath = path.resolve(document.uri.fsPath);
      if (!/\.(?:jsp|css|js|mjs|cjs|html?|xhtml)$/i.test(savedPath)) {
        return;
      }

      const relativeToWebapp = lastSimpleBrowserWebappRoot
        ? path.relative(lastSimpleBrowserWebappRoot, savedPath)
        : "..";
      const isInLastWebapp =
        relativeToWebapp !== "" &&
        relativeToWebapp !== ".." &&
        !relativeToWebapp.startsWith(`..${path.sep}`) &&
        !path.isAbsolute(relativeToWebapp);

      if (lastSimpleBrowserUrl && isInLastWebapp) {
        try {
          await vscode.commands.executeCommand(
            "simpleBrowser.show",
            lastSimpleBrowserUrl
          );
        } catch (error) {
          vscode.window.showErrorMessage(
            messages.simpleBrowserRefreshFailed(error)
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

  return module.exports;
}

function deactivate() {}

module.exports = {
  activate,
  deactivate,
  getCurrentPageUrl
};

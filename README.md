# Tomcat Browser

현재 편집 중인 파일을 Tomcat URL로 변환해 VS Code의 Simple Browser에 여는 확장입니다.

## 표시 언어

명령 이름, 설정 설명, 오류 메시지는 VS Code 표시 언어에 맞춰 표시합니다. 한국어 환경에서는 한국어를 사용하고, 그 외의 환경에서는 영어를 사용합니다. 표시 언어는 VS Code의 `Configure Display Language` 명령에서 바꿀 수 있습니다.

## 요구 사항

- VS Code 1.80 이상
- Tomcat 서버가 실행 중이어야 합니다(기본 `http://localhost:8080`).
- 단축키: `Ctrl+Alt+T`

## 동작

워크스페이스 루트의 `src/main/webapp` 또는 `WebContent` 아래 파일을 다음 URL로 엽니다.
`tomcatBrowser.webappPath`가 비어 있으면 `src/main/webapp`을 먼저 찾고, 없으면 `WebContent`를 찾습니다.

```text
http://localhost:8080/<context-path>/<webapp-relative-path>
```

예:

```text
WebContent/pages/index.jsp
→ http://localhost:8080/<context-path>/pages/index.jsp
```

`<context-path>`는 Tomcat 컨텍스트 경로입니다. `tomcatBrowser.contextPath` 설정을 비워 두면 워크스페이스 루트 폴더명이 사용되고, 값을 지정하면 그 값이 사용됩니다.

## 실행

1. 이 폴더를 VS Code에서 엽니다.
2. `F5`를 눌러 Extension Development Host를 실행합니다.
3. 새 창에서 테스트 JSP 프로젝트가 열립니다.
4. JSP 파일을 열고 `Ctrl+Alt+T`를 누릅니다.

또는 명령 팔레트에서 `Tomcat Browser: Open Current JSP Page`를 실행합니다.
기본 PC 브라우저로 열려면 `Tomcat Browser: Open Current JSP Page in External Browser`를 실행합니다.
외부 브라우저 명령은 OS 기본 브라우저를 사용하며, Chrome/Edge를 직접 선택하는 기능은 아닙니다.
마지막으로 연 웹앱 안의 JSP 또는 CSS를 저장하면 Simple Browser 페이지를 다시 엽니다. 외부 브라우저는 저장 시 자동으로 갱신되지 않습니다.


## 테스트

```bash
npm test
```

## VSIX 패키징

확장 프로그램을 VSIX 파일로 패키징하려면 다음 명령을 실행합니다.

```bash
npm install
npm run package
```

실행이 끝나면 프로젝트 루트에 `tomcat-browser-0.1.0.vsix` 파일이 생성됩니다.
생성된 VSIX는 다음 명령으로 설치할 수 있습니다.

```bash
code --install-extension tomcat-browser-0.1.0.vsix
```

## 다른 PC에서 설치

Git에서 최신 변경을 받은 뒤 저장소 루트에 있는 VSIX 파일을 바로 설치할 수 있습니다.

```bash
git pull
code --install-extension tomcat-browser-0.1.0.vsix
```

GitHub에서 저장소를 ZIP으로 내려받은 경우에도 압축을 푼 폴더에서 위 설치 명령을 실행할 수 있습니다.

## 워크스페이스 오류가 발생할 때

`워크스페이스를 먼저 열어야 합니다` 메시지가 나오면 Extension Development Host 창에서
`파일 > 폴더 열기`로 JSP 프로젝트 폴더를 연 뒤 다시 실행합니다.

확장은 현재 편집 파일의 워크스페이스를 먼저 찾고, 찾지 못하면 첫 번째 열린
워크스페이스 폴더를 사용합니다.

## 설정

- `tomcatBrowser.baseUrl`: 기본값 `http://localhost:8080`
- `tomcatBrowser.contextPath`: 기본값 빈 문자열. 빈 문자열이면 워크스페이스 루트 폴더명이 컨텍스트 경로로 사용됩니다.
- `tomcatBrowser.webappPath`: 기본값 빈 문자열. 빈 문자열이면 `src/main/webapp`을 먼저 찾고, 없으면 `WebContent`를 사용합니다. 값을 지정하면 지정한 워크스페이스 상대 경로를 사용합니다.

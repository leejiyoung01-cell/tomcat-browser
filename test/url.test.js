"use strict";

const assert = require("node:assert/strict");
const { buildTomcatUrl } = require("../url");

// 기본 변환
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080",
    contextPath: "app",
    relativePath: "pages/index.jsp"
  }),
  "http://localhost:8080/app/pages/index.jsp"
);

// baseUrl 끝 슬래시와 contextPath 양쪽 슬래시 정규화
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080/",
    contextPath: "/app/",
    relativePath: "index.jsp"
  }),
  "http://localhost:8080/app/index.jsp"
);

// baseUrl의 하위 경로 보존
assert.equal(
  buildTomcatUrl({
    baseUrl: "https://example.test/tomcat/",
    contextPath: "app",
    relativePath: "index.jsp"
  }),
  "https://example.test/tomcat/app/index.jsp"
);

assert.throws(
  () =>
    buildTomcatUrl({
      baseUrl: "ftp://example.test",
      contextPath: "app",
      relativePath: "index.jsp"
    }),
  /HTTP or HTTPS/
);

assert.throws(
  () =>
    buildTomcatUrl({
      baseUrl: "http://example.test/?mode=dev",
      contextPath: "app",
      relativePath: "index.jsp"
    }),
  /query/
);

// 컨텍스트 경로가 비어 있으면 생략
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080",
    contextPath: "",
    relativePath: "index.jsp"
  }),
  "http://localhost:8080/index.jsp"
);

// 윈도우 백슬래시 경로
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080",
    contextPath: "app",
    relativePath: "pages\\index.jsp"
  }),
  "http://localhost:8080/app/pages/index.jsp"
);

// 공백·한글 경로 인코딩
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080",
    contextPath: "내 앱",
    relativePath: "my page/한글.jsp"
  }),
  "http://localhost:8080/%EB%82%B4%20%EC%95%B1/my%20page/%ED%95%9C%EA%B8%80.jsp"
);

console.log("url.test.js: all tests passed");

"use strict";

const assert = require("node:assert/strict");
const { buildTomcatUrl } = require("../url");

// 기본 변환
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080",
    contextPath: "testjsp",
    relativePath: "htmlcss/jquery02.jsp"
  }),
  "http://localhost:8080/testjsp/htmlcss/jquery02.jsp"
);

// baseUrl 끝 슬래시와 contextPath 양쪽 슬래시 정규화
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080/",
    contextPath: "/testjsp/",
    relativePath: "index.jsp"
  }),
  "http://localhost:8080/testjsp/index.jsp"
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
    contextPath: "testjsp",
    relativePath: "htmlcss\\jquery02.jsp"
  }),
  "http://localhost:8080/testjsp/htmlcss/jquery02.jsp"
);

// 공백·한글 파일명 인코딩
assert.equal(
  buildTomcatUrl({
    baseUrl: "http://localhost:8080",
    contextPath: "testjsp",
    relativePath: "my page/한글.jsp"
  }),
  "http://localhost:8080/testjsp/my%20page/%ED%95%9C%EA%B8%80.jsp"
);

console.log("url.test.js: all tests passed");

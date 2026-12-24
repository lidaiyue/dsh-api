import test from "node:test";
import assert from "node:assert/strict";

import { parseImportText } from "../lib/api/import.js";

test("parses OpenAPI 3.x JSON with $ref schemas and servers", () => {
  const doc = {
    openapi: "3.0.3",
    info: { title: "Shop API", version: "1.0.0" },
    servers: [{ url: "https://api.example.com/{env}/v1", variables: { env: { default: "prod" } } }],
    components: {
      schemas: {
        UserInput: {
          type: "object",
          properties: { name: { type: "string" }, age: { type: "integer" } },
        },
        User: {
          type: "object",
          properties: { id: { type: "integer" }, name: { type: "string" } },
        },
      },
    },
    paths: {
      "/users/{id}": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        post: {
          tags: ["Users"],
          summary: "Update user",
          parameters: [{ name: "X-Trace", in: "header", schema: { type: "string" } }],
          requestBody: {
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/UserInput" } },
            },
          },
          responses: {
            200: {
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/User" } },
              },
            },
          },
        },
      },
    },
  };
  const result = parseImportText(JSON.stringify(doc));
  assert.equal(result.format, "openapi");
  assert.equal(result.baseUrlHint.baseUrl, "https://api.example.com/prod/v1");
  assert.equal(result.endpoints.length, 1);
  const ep = result.endpoints[0];
  assert.equal(ep.method, "POST");
  assert.equal(ep.path, "/users/{id}");
  assert.equal(ep.controller, "Users");
  assert.equal(ep.name, "Update user");
  assert.equal(ep.params.path[0].name, "id");
  assert.equal(ep.params.headers[0].name, "X-Trace");
  assert.equal(ep.params.bodyMode, "json");
  assert.deepEqual(JSON.parse(ep.params.bodyExample), { name: "", age: 0 });
  assert.deepEqual(JSON.parse(ep.responseExample), { id: 0, name: "" });
});

test("parses Swagger 2.0 JSON", () => {
  const doc = {
    swagger: "2.0",
    host: "localhost:8080",
    basePath: "/api",
    schemes: ["http"],
    definitions: { Item: { type: "object", properties: { title: { type: "string" } } } },
    paths: {
      "/items": {
        get: {
          tags: ["Items"],
          summary: "List items",
          parameters: [{ name: "q", in: "query", type: "string", default: "book" }],
          responses: { 200: { schema: { type: "array", items: { $ref: "#/definitions/Item" } } } },
        },
      },
    },
  };
  const result = parseImportText(JSON.stringify(doc));
  assert.equal(result.format, "swagger");
  assert.equal(result.baseUrlHint.baseUrl, "http://localhost:8080/api");
  assert.equal(result.endpoints[0].params.query[0].defaultValue, "book");
  assert.deepEqual(JSON.parse(result.endpoints[0].responseExample), [{ title: "" }]);
});

test("parses Postman Collection v2 JSON with nested folders and bodies", () => {
  const doc = {
    info: { name: "Demo", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
    item: [
      {
        name: "Auth",
        item: [
          {
            name: "Login",
            request: {
              method: "POST",
              header: [{ key: "X-App", value: "web" }],
              url: {
                raw: "https://demo.local/api/users/:id?verbose=1",
                query: [{ key: "verbose", value: "1" }],
                variable: [{ key: "id", value: "42" }],
              },
              auth: { type: "bearer", bearer: [{ key: "token", value: "tok_1" }] },
              body: { mode: "raw", raw: '{"u":"a"}', options: { raw: { language: "json" } } },
            },
          },
          {
            name: "Upload",
            request: {
              method: "POST",
              url: "https://demo.local/upload",
              body: { mode: "formdata", formdata: [{ key: "title", value: "hi", type: "text" }] },
            },
          },
        ],
      },
    ],
  };
  const result = parseImportText(JSON.stringify(doc));
  assert.equal(result.format, "postman");
  assert.equal(result.baseUrlHint.baseUrl, "https://demo.local");
  assert.equal(result.endpoints.length, 2);
  const login = result.endpoints[0];
  assert.equal(login.controller, "Auth");
  assert.equal(login.path, "/api/users/{id}");
  assert.equal(login.params.headers.find((h) => h.name === "Authorization").defaultValue, "Bearer tok_1");
  assert.equal(login.params.bodyMode, "json");
  assert.equal(login.params.bodyExample, '{"u":"a"}');
  const upload = result.endpoints[1];
  assert.equal(upload.params.bodyMode, "form");
  assert.equal(upload.params.bodyExample, "title=hi");
});

test("parses cURL commands including continuations, auth and forms", () => {
  const curl = [
    "curl -X POST 'https://api.test/v1/login?lang=zh' \\",
    "  -H 'Content-Type: application/json' \\",
    "  -u alice:secret \\",
    "  -d '{\"name\":\"alice\"}'",
  ].join("\n");
  const result = parseImportText(curl);
  assert.equal(result.format, "curl");
  assert.equal(result.baseUrlHint.baseUrl, "https://api.test");
  const ep = result.endpoints[0];
  assert.equal(ep.method, "POST");
  assert.equal(ep.path, "/v1/login");
  assert.equal(ep.params.query[0].name, "lang");
  assert.equal(ep.params.query[0].defaultValue, "zh");
  assert.equal(ep.params.headers.find((h) => h.name === "Authorization").defaultValue, "Basic " + Buffer.from("alice:secret").toString("base64"));
  assert.equal(ep.params.bodyMode, "json");
  assert.equal(ep.params.bodyExample, '{"name":"alice"}');

  const getWithData = parseImportText("curl -G https://api.test/search -d 'q=node'");
  assert.equal(getWithData.endpoints[0].method, "GET");
  assert.equal(getWithData.endpoints[0].params.query[0].defaultValue, "node");
  assert.equal(getWithData.endpoints[0].params.bodyMode, "none");

  assert.throws(() => parseImportText("   "), /empty-import/);
  assert.throws(() => parseImportText("not valid json or curl"), /unsupported-format/);
});

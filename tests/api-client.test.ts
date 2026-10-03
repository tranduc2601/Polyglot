import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { api } from "../apps/web/src/api.js";

test("web API: abort while reading the response stays a cancellation, not an unavailable service", async () => {
  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    response.write('{"data":');
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const fetchBefore = globalThis.fetch;
  const documentBefore = Object.getOwnPropertyDescriptor(
    globalThis,
    "document",
  );
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { documentElement: { lang: "en" } },
  });
  let headersReceived!: () => void;
  const received = new Promise<void>((resolve) => {
    headersReceived = resolve;
  });
  globalThis.fetch = async (input, init) => {
    const response = await fetchBefore(
      `http://127.0.0.1:${address.port}${input}`,
      init,
    );
    headersReceived();
    return response;
  };
  const controller = new AbortController();
  try {
    const pending = api("/held", "GET", undefined, controller.signal);
    const rejection = assert.rejects(
      pending,
      (error: Error) => error.name === "AbortError",
    );
    await received;
    await new Promise((resolve) => setImmediate(resolve));
    controller.abort();
    await rejection;
  } finally {
    controller.abort();
    globalThis.fetch = fetchBefore;
    if (documentBefore)
      Object.defineProperty(globalThis, "document", documentBefore);
    else Reflect.deleteProperty(globalThis, "document");
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

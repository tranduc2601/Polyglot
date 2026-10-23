import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { checkDevStartup } from "../scripts/dev-preflight.js";

test("an existing healthy app is reused without starting more services", async () => {
  const server = createServer((req, res) => {
    if (req.url === "/api/v1/status") {
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          data: {
            services: {
              identity: "ready",
              learning: "ready",
              community: "ready",
              tutor: "ready",
            },
          },
        }),
      );
    } else {
      res.end(
        '<title>Polyglot</title><script type="module" src="/src/main.tsx"></script>',
      );
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as { port: number }).port;
  try {
    assert.equal(await checkDevStartup({ gateway: port, web: port }), true);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("a foreign listener is reported instead of starting a conflicting stack", async () => {
  const server = createServer((_req, res) => res.end("unrelated service"));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as { port: number }).port;
  try {
    await assert.rejects(checkDevStartup({ gateway: port }), /already in use/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("free ports admit a fresh start", async () => {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as { port: number }).port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  assert.equal(await checkDevStartup({ gateway: port }), false);
});

import { createServer as createHttpServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createServer, mergeConfig, type ProxyOptions } from "vite";
import baseConfig from "../apps/web/vite.config.js";

const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(
    (entry) =>
      entry?.family === "IPv4" &&
      !entry.internal &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address),
  )
  .map((entry) => entry!.address);
const address =
  process.argv[2] ??
  addresses.find((ip) => ip.startsWith("192.168.")) ??
  addresses[0];
if (!address || !addresses.includes(address))
  throw new Error(
    "Choose this laptop's private LAN IPv4 address. VPN/public addresses are not accepted.",
  );
const status = await fetch("http://127.0.0.1:4100/api/v1/status", {
  signal: AbortSignal.timeout(2000),
});
if (!status.ok)
  throw new Error("Start the local backend with npm run dev first.");
const root = fileURLToPath(new URL("../", import.meta.url));
const directory = join(root, ".data", "local-lan-qa");
const metadataPath = join(directory, "metadata.json");
const metadata = existsSync(metadataPath)
  ? JSON.parse(readFileSync(metadataPath, "utf8").replace(/^\uFEFF/, ""))
  : null;
if (
  metadata?.address !== address ||
  Date.parse(metadata.expires) < Date.now() + 86400000
) {
  const result = spawnSync(
    "pwsh",
    [
      "-NoProfile",
      "-NonInteractive",
      "-File",
      join(root, "scripts", "prepare-lan-certificate.ps1"),
      "-Address",
      address,
      "-OutputDirectory",
      directory,
    ],
    { windowsHide: true, stdio: "inherit" },
  );
  if (result.error || result.status !== 0)
    throw new Error(
      "Local TLS certificate creation failed; no backend was changed.",
    );
}
const origin = `https://${address}:5443`;
const apiProxy: ProxyOptions = {
  target: "http://127.0.0.1:4100",
  changeOrigin: false,
  configure(proxy) {
    proxy.on("proxyReq", (outgoing, incoming) => {
      if (incoming.headers.origin === origin)
        outgoing.setHeader("origin", "http://localhost:5173");
    });
  },
};
const server = await createServer(
  mergeConfig(baseConfig, {
    configFile: false,
    cacheDir: join(directory, "vite-cache"),
    server: {
      host: address,
      port: 5443,
      strictPort: true,
      https: {
        pfx: readFileSync(join(directory, "server.pfx")),
        passphrase: readFileSync(join(directory, "server.secret"), "utf8"),
      },
      proxy: { "/api": apiProxy },
    },
  }),
);
const certificate = readFileSync(join(directory, "polyglot-local-qa.cer"));
const download = createHttpServer((request, response) => {
  if (request.method !== "GET" || request.url !== "/polyglot-local-qa.cer") {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    "content-type": "application/x-x509-ca-cert",
    "content-disposition": 'attachment; filename="polyglot-local-qa.cer"',
    "cache-control": "no-store",
  });
  response.end(certificate);
});
try {
  await server.listen();
  await new Promise<void>((resolve, reject) => {
    download.once("error", reject);
    download.listen(5444, address, resolve);
  });
  console.log(`Private LAN app: ${origin}`);
  console.log(
    `Phone certificate: http://${address}:5444/polyglot-local-qa.cer`,
  );
  console.log(
    "Install and trust this local certificate on test phones before using camera/mic. No system trust store, firewall or backend configuration was changed.",
  );
} catch (error) {
  await server.close();
  download.close();
  throw error;
}
async function close() {
  download.close();
  await server.close();
}
process.once("SIGINT", close);
process.once("SIGTERM", close);

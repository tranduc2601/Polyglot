import { assertInternalServiceTransport } from "./tls.js";

export type DomainServiceName = "identity" | "learning" | "community" | "tutor" | "gateway";

export const SERVICE_DEFAULT_PORTS: Record<DomainServiceName, number> = {
  gateway: 4100,
  identity: 4101,
  learning: 4102,
  community: 4103,
  tutor: 4104,
};

/**
 * Resolves an internal service endpoint via explicit env override, Docker DNS (`http(s)://<service>:<port>`),
 * Kubernetes DNS (`<service>.<ns>.svc.<clusterDomain>:<port>`), or local loopback fallback.
 */
export function resolveServiceUrl(
  service: DomainServiceName,
  env: Record<string, string | undefined> = process.env,
): string {
  const override = env[`${service.toUpperCase()}_URL`]?.trim();
  if (override) {
    assertInternalServiceTransport(override, { label: `${service.toUpperCase()}_URL`, env });
    return override.replace(/\/+$/, "");
  }

  const mode = (env.SERVICE_DISCOVERY_MODE ?? "env").trim().toLowerCase();
  const tlsRequired = env.INTERNAL_TLS_REQUIRED === "true" || env.INTERNAL_TLS_REQUIRED === "1";
  const scheme = tlsRequired ? "https" : "http";
  const port = Number(env[`${service.toUpperCase()}_PORT`] ?? SERVICE_DEFAULT_PORTS[service]);

  let resolved: string;
  if (mode === "docker") {
    resolved = `${scheme}://${service}:${port}`;
  } else if (mode === "k8s" || mode === "kubernetes") {
    const ns = (env.K8S_NAMESPACE ?? "polyglot").trim() || "polyglot";
    const domain = (env.K8S_CLUSTER_DOMAIN ?? "svc.cluster.local").trim() || "svc.cluster.local";
    resolved = `${scheme}://${service}.${ns}.${domain}:${port}`;
  } else {
    resolved = `${scheme}://127.0.0.1:${port}`;
  }

  assertInternalServiceTransport(resolved, { label: `${service.toUpperCase()}_URL`, env });
  return resolved;
}

export function resolveServiceUrls(
  env: Record<string, string | undefined> = process.env,
): Record<"identity" | "learning" | "community" | "tutor", string> {
  return {
    identity: resolveServiceUrl("identity", env),
    learning: resolveServiceUrl("learning", env),
    community: resolveServiceUrl("community", env),
    tutor: resolveServiceUrl("tutor", env),
  };
}

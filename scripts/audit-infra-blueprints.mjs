import { access, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

function checkBalancedBraces(text, label, errors) {
  let depth = 0;
  for (const ch of text) {
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth < 0) {
        errors.push(`UNBALANCED_BRACES: extra '}' in ${label}`);
        return;
      }
    }
  }
  if (depth !== 0) {
    errors.push(`UNBALANCED_BRACES: unclosed '{' (depth=${depth}) in ${label}`);
  }
}

function assertIncludes(text, needle, label, errors) {
  if (!text.includes(needle)) {
    errors.push(`MISSING_BLUEPRINT_TOKEN: ${label} (expected "${needle}")`);
  }
}

/**
 * Pure Node validator checking structural integrity, security hardening, and rollout
 * safety across Docker, Compose, Nginx, GitHub Actions CI, Helm, K8s, and Terraform.
 */
export async function runInfraBlueprintsAudit(repoRoot = ".") {
  const root = resolve(repoRoot);
  const errors = [];
  const checkedFiles = [];

  async function readRequired(rel, assertions = []) {
    const abs = join(root, rel);
    try {
      await access(abs);
    } catch {
      errors.push(`MISSING_FILE: ${rel}`);
      return "";
    }
    const content = await readFile(abs, "utf8");
    if (!content.trim()) {
      errors.push(`EMPTY_FILE: ${rel}`);
      return content;
    }
    checkedFiles.push(rel);
    for (const needle of assertions) {
      assertIncludes(content, needle, rel, errors);
    }
    return content;
  }

  // 1. Dockerfiles & Compose hardening
  await readRequired("infra/Dockerfile.service", [
    "HEALTHCHECK",
    "/health/live",
    "USER node",
    "--mount=type=cache",
  ]);
  await readRequired("infra/Dockerfile.web", [
    "HEALTHCHECK",
    "/healthz",
    "nginx-unprivileged",
    "--mount=type=cache",
  ]);
  await readRequired("infra/compose.app.yaml", [
    "read_only: true",
    "cap_drop:",
    "update_config:",
    "failure_action: rollback",
    "resources:",
  ]);

  // 2. Nginx load balancing & rollout templates
  for (const rel of [
    "infra/nginx.conf",
    "infra/nginx.tls.conf.template",
    "infra/nginx/blue-green.upstream.conf.template",
    "infra/nginx/canary.upstream.conf.template",
  ]) {
    const txt = await readRequired(rel, ["least_conn;", "upstream gateway_pool"]);
    if (txt) checkBalancedBraces(txt, rel, errors);
  }

  // 3. Observability JSON & Prometheus rules
  const grafanaRaw = await readRequired("infra/observability/grafana-dashboard.json");
  if (grafanaRaw) {
    try {
      const parsed = JSON.parse(grafanaRaw);
      if (!Array.isArray(parsed.panels) || parsed.panels.length === 0) {
        errors.push("INVALID_GRAFANA_DASHBOARD: panels must be a non-empty array");
      }
    } catch (err) {
      errors.push(
        `INVALID_JSON: infra/observability/grafana-dashboard.json (${err instanceof Error ? err.message : String(err)})`,
      );
    }
  }
  await readRequired("infra/observability/prometheus.yml", ["scrape_configs:", "gateway:4100"]);
  await readRequired("infra/observability/alerts.yml", ["PolyglotErrorBudgetFastBurn", "groups:"]);

  // 4. CI/CD workflow
  await readRequired(".github/workflows/ci.yml", [
    "actions/cache@v4",
    "audit-infra-blueprints.mjs",
    "npm run verify",
    "npm run test:ci",
  ]);

  // 5. Helm DRY chart
  await readRequired("infra/helm/polyglot/Chart.yaml", ["apiVersion: v2", "name: polyglot"]);
  await readRequired("infra/helm/polyglot/values.yaml", ["gateway:", "identity:", "learning:", "community:", "tutor:", "web:"]);
  await readRequired("infra/helm/polyglot/values-prod.yaml", ["serviceDiscoveryMode:"]);
  await readRequired("infra/helm/polyglot/templates/_helpers.tpl", ["polyglot.labels"]);
  await readRequired("infra/helm/polyglot/templates/workloads.yaml", [
    "RollingUpdate",
    "maxUnavailable: 0",
    "livenessProbe:",
    "readinessProbe:",
    "runAsNonRoot: true",
    "readOnlyRootFilesystem: true",
    "HorizontalPodAutoscaler",
    "PodDisruptionBudget",
    "NetworkPolicy",
  ]);

  // 6. K8s overlay reference
  await readRequired("infra/k8s/kustomization.yaml", ["base-security-scaling.yaml"]);
  await readRequired("infra/k8s/base-security-scaling.yaml", [
    "automountServiceAccountToken: false",
    "NetworkPolicy",
    "HorizontalPodAutoscaler",
  ]);

  // 7. Terraform multi-region blueprint
  for (const tfRel of [
    "infra/terraform/variables.tf",
    "infra/terraform/main.tf",
    "infra/terraform/outputs.tf",
    "infra/terraform/modules/multi-region/main.tf",
  ]) {
    const tf = await readRequired(tfRel);
    if (tf) checkBalancedBraces(tf, tfRel, errors);
  }

  return {
    ok: errors.length === 0,
    checkedAt: new Date().toISOString(),
    checkedFileCount: checkedFiles.length,
    errors,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const report = await runInfraBlueprintsAudit();
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

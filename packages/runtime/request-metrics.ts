import { randomBytes } from "node:crypto";
import { getRequestContext } from "./runtime-safety.js";

export interface RecordedSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  service: string;
  name: string;
  kind: "db" | "http" | "internal";
  durationMs: number;
  status: "ok" | "error";
  recordedAt: string;
}

export type OtlpSpanExporter = (
  spans: readonly RecordedSpan[],
) => void | Promise<void>;

let activeOtlpExporter: OtlpSpanExporter | null = null;

export function newSpanIdHex(): string {
  return randomBytes(8).toString("hex");
}

export function registerOtlpSpanExporter(
  exporter: OtlpSpanExporter | null,
): void {
  activeOtlpExporter = exporter;
}

export function isTracingExporterActive(): boolean {
  return Boolean(activeOtlpExporter || process.env.OTEL_EXPORTER_OTLP_ENDPOINT);
}

export function recordTraceSpan(span: {
  name: string;
  kind: "db" | "http" | "internal";
  durationMs: number;
  status?: "ok" | "error";
}): void {
  if (!isTracingExporterActive()) return;
  const ctx = getRequestContext();
  if (!ctx) return;
  const entry: RecordedSpan = {
    traceId: ctx.traceId,
    spanId: newSpanIdHex(),
    parentSpanId: ctx.spanId,
    service: ctx.service,
    name: span.name,
    kind: span.kind,
    durationMs: Number(Math.max(0, span.durationMs).toFixed(2)),
    status: span.status ?? "ok",
    recordedAt: new Date().toISOString(),
  };
  if (activeOtlpExporter) {
    try {
      void activeOtlpExporter([entry]);
    } catch {
      return;
    }
  }
}

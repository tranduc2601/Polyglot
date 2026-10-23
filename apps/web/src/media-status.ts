export function mediaCallStatus(
  phase: string,
  everConnected: boolean,
  roomState?: string,
  waiting = false,
): "idle" | "waiting" | "connecting" | "connected" | "ended" {
  if (phase === "connected") return "connected";
  if (waiting || roomState === "offered" || phase === "waiting") return "waiting";
  if (["connecting", "new", "disconnected"].includes(phase)) return "connecting";
  return everConnected ? "ended" : "idle";
}

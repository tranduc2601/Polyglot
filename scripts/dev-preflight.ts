import { createConnection } from "node:net";

export async function checkDevStartup(
  ports: Record<string, number> & { gateway: number },
): Promise<boolean> {
  const occupied = (
    await Promise.all(
      [...new Set(Object.values(ports))].map(
        (port) =>
          new Promise<number | null>((resolve) => {
            const socket = createConnection({ host: "127.0.0.1", port });
            const done = (open: boolean) => {
              socket.destroy();
              resolve(open ? port : null);
            };
            socket.setTimeout(350);
            socket.once("connect", () => done(true));
            socket.once("error", () => done(false));
            socket.once("timeout", () => done(false));
          }),
      ),
    )
  ).filter((port): port is number => port !== null);
  if (!occupied.length) return false;
  if (occupied.length === new Set(Object.values(ports)).size) {
    try {
      const response = await fetch(
        `http://127.0.0.1:${ports.gateway}/api/v1/status`,
        {
          signal: AbortSignal.timeout(1500),
        },
      );
      const status = (await response.json()) as {
        data?: { services?: Record<string, string> };
      };
      const ready =
        response.ok &&
        ["identity", "learning", "community", "tutor"].every(
          (name) => status.data?.services?.[name] === "ready",
        );
      if (ready && !ports.web) return true;
      if (ready) {
        const web = await fetch(`http://127.0.0.1:${ports.web}/`, {
          signal: AbortSignal.timeout(1500),
        });
        const html = await web.text();
        if (
          web.ok &&
          /<title>[^<]*polyglot/i.test(html) &&
          html.includes("/src/main.tsx")
        )
          return true;
      }
    } catch (err) {
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "dev_preflight_probe_failed",
          errorName: err instanceof Error ? err.name : "UnknownError",
        }),
      );
    }
  }
  throw new Error(
    `Ports ${occupied.join(", ")} are already in use. Check the existing app before starting another instance. No running process was stopped.`,
  );
}

interface IncidentServer {
  port: number;
  stop: (force?: boolean) => void;
}

const ROUTES: Record<string, { delay: number; status: number; body: Record<string, unknown> }> = {
  "/api/healthz": { delay: 180, status: 200, body: { status: "ok", region: "me-central-1" } },
  "/payments/healthz": {
    delay: 2400,
    status: 200,
    body: { status: "degraded: card auth p95 2.4s", region: "me-central-1" },
  },
  "/": { delay: 320, status: 200, body: { status: "ok" } },
};

export function startIncidentServer(): IncidentServer {
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      const route = ROUTES[new URL(request.url).pathname];
      if (!route) return new Response("not found", { status: 404 });
      await Bun.sleep(route.delay);
      return Response.json(route.body, { status: route.status });
    },
  });
  return { port: server.port ?? 0, stop: (force) => server.stop(force) };
}

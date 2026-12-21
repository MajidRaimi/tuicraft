import { chmodSync, existsSync, unlinkSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { encode, lines, type Request, type Response } from "./protocol.ts";
import type { SidecarStore } from "./store.ts";

function handle(store: SidecarStore, request: Request): Response {
  switch (request.type) {
    case "ping": {
      const count = store.getState().apps.length;
      return { id: request.id, ok: true, detail: `${count} app${count === 1 ? "" : "s"} open` };
    }
    case "open":
      return { id: request.id, ok: true, detail: store.open(request.name, request.app, request.cwd) };
    case "push": {
      const count = store.push(request.source, request.value);
      return count
        ? {
            id: request.id,
            ok: true,
            detail: `updated ${request.source} in ${count} app${count === 1 ? "" : "s"}`,
          }
        : { id: request.id, ok: false, error: `no open app has a push source named "${request.source}"` };
    }
  }
}

export function listen(path: string, store: SidecarStore): Server {
  if (existsSync(path)) unlinkSync(path);
  const server = createServer((socket) => {
    socket.on(
      "data",
      lines((line) => {
        let response: Response;
        try {
          response = handle(store, JSON.parse(line) as Request);
        } catch (error) {
          response = { id: "?", ok: false, error: (error as Error).message };
        }
        socket.write(encode(response));
      }),
    );
    socket.on("error", () => undefined);
  });
  server.listen(path, () => chmodSync(path, 0o600));
  return server;
}

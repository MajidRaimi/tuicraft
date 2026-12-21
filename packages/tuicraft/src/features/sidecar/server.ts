import { chmodSync, existsSync, unlinkSync } from "node:fs";
import { connect, createServer, type Server, type Socket } from "node:net";
import { errorCode, errorMessage } from "../../shared/errors.ts";
import { encode, lines, type Request, type Response } from "./protocol.ts";
import type { SidecarStore } from "./store.ts";

const PROBE_TIMEOUT_MS = 500;

async function handle(store: SidecarStore, request: Request): Promise<Response> {
  switch (request.type) {
    case "ping": {
      const count = store.getState().apps.length;
      return { id: request.id, ok: true, detail: `${count} app${count === 1 ? "" : "s"} open` };
    }
    case "open":
      return { id: request.id, ok: true, detail: await store.open(request.name, request.app, request.cwd) };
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

async function respond(store: SidecarStore, line: string): Promise<Response> {
  try {
    return await handle(store, JSON.parse(line) as Request);
  } catch (error) {
    return { id: "?", ok: false, error: errorMessage(error) };
  }
}

function serve(store: SidecarStore, socket: Socket): void {
  let queue = Promise.resolve();
  socket.on(
    "data",
    lines((line) => {
      queue = queue.then(async () => {
        const response = await respond(store, line);
        if (!socket.destroyed) socket.write(encode(response));
      });
    }),
  );
  socket.on("error", () => undefined);
}

export function socketAnswers(path: string, timeoutMs = PROBE_TIMEOUT_MS): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(path);
    const finish = (alive: boolean) => {
      clearTimeout(timer);
      socket.destroy();
      resolve(alive);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

function bind(path: string, store: SidecarStore): Promise<Server | null> {
  const server = createServer((socket) => serve(store, socket));
  return new Promise((resolve, reject) => {
    server.once("error", (error) => (errorCode(error) === "EADDRINUSE" ? resolve(null) : reject(error)));
    server.listen(path, () => {
      chmodSync(path, 0o600);
      resolve(server);
    });
  });
}

export async function listen(path: string, store: SidecarStore): Promise<Server | null> {
  if (existsSync(path)) {
    if (await socketAnswers(path)) return null;
    unlinkSync(path);
  }
  return bind(path, store);
}

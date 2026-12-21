import type { Server } from "node:net";
import { listen } from "../../src/features/sidecar/server.ts";
import { createSidecarStore, type SidecarStore } from "../../src/features/sidecar/store.ts";

export interface RunningSidecar {
  store: SidecarStore;
  server: Server;
  close(): Promise<void>;
}

export async function startSidecarServer(socket: string): Promise<RunningSidecar> {
  const store = createSidecarStore();
  const server = listen(socket, store);
  if (!server.listening) await new Promise((resolve) => server.once("listening", resolve));
  return {
    store,
    server,
    close: () =>
      new Promise<void>((resolve) => {
        store.stopAll();
        server.close(() => resolve());
      }),
  };
}

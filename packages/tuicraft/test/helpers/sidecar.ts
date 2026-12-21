import type { Server } from "node:net";
import { listen } from "../../src/features/sidecar/server.ts";
import {
  createSidecarStore,
  type SidecarStore,
  type SidecarStoreOptions,
} from "../../src/features/sidecar/store.ts";

export interface RunningSidecar {
  store: SidecarStore;
  server: Server;
  close(): Promise<void>;
}

export async function startSidecarServer(
  socket: string,
  options: SidecarStoreOptions = {},
): Promise<RunningSidecar> {
  const store = createSidecarStore(options);
  const server = await listen(socket, store);
  if (!server) throw new Error(`a sidecar already answers on ${socket}`);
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

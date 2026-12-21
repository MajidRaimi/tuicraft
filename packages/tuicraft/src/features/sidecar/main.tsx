import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { agentText } from "../../shared/agent-text.ts";
import { exec } from "../../shared/exec.ts";
import { socketPath } from "../../shared/paths.ts";
import { adapterByName } from "../adapters/detect.ts";
import { deliver } from "./actions.ts";
import { SidecarApp } from "./app.tsx";
import { listen } from "./server.ts";
import { createSidecarStore } from "./store.ts";

export interface SidecarOptions {
  key: string;
  adapter: string;
  origin: string;
}

export async function runSidecar({ key, adapter: adapterName, origin }: SidecarOptions): Promise<boolean> {
  const adapter = adapterByName(adapterName, exec);
  if (!adapter) throw new Error(`unknown adapter "${adapterName}"`);
  const store = createSidecarStore();
  const server = await listen(socketPath(key), store);
  if (!server) return false;
  const renderer = await createCliRenderer({ exitOnCtrlC: true });

  const send = (app: string, rawText: string) => {
    store.setStatus({ text: `sending: ${agentText(rawText)}`, tone: "info" });
    void deliver(adapter, origin, app, rawText).then((record) => {
      const { text } = record;
      const { sent, confirmed } = record.delivery;
      store.setStatus(
        confirmed
          ? { text: `delivered: ${text}`, tone: "success" }
          : sent
            ? { text: `sent, not confirmed on screen: ${text}`, tone: "warning" }
            : { text: `could not send: ${record.delivery.detail ?? "unknown error"}`, tone: "danger" },
      );
    });
  };

  renderer.on("destroy", () => {
    store.stopAll();
    server.close();
  });
  createRoot(renderer).render(<SidecarApp store={store} send={send} />);
  return true;
}

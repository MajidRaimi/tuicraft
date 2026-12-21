import { connect } from "node:net";
import { encode, lines, type Request, type Response } from "../sidecar/protocol.ts";

type Payload = Request extends infer R ? (R extends Request ? Omit<R, "id"> : never) : never;

export const REQUEST_TIMEOUT_MS = 4_000;
export const PING_TIMEOUT_MS = 800;
export const STARTUP_TIMEOUT_MS = 8_000;
const STARTUP_RETRY_MS = 150;

export function request(path: string, payload: Payload, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const id = Math.random().toString(36).slice(2);
  return new Promise((resolve, reject) => {
    const socket = connect(path);
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("the sidecar did not answer in time"));
    }, timeoutMs);
    socket.on("connect", () => socket.write(encode({ ...payload, id } as Request)));
    socket.on(
      "data",
      lines((line) => {
        clearTimeout(timer);
        socket.end();
        resolve(JSON.parse(line) as Response);
      }),
    );
    socket.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

export async function pingSidecar(path: string): Promise<string | null> {
  try {
    const response = await request(path, { type: "ping" }, PING_TIMEOUT_MS);
    return response.ok ? response.detail : null;
  } catch {
    return null;
  }
}

export async function waitForSidecar(path: string, timeoutMs = STARTUP_TIMEOUT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await pingSidecar(path)) !== null) return true;
    await new Promise((resolve) => setTimeout(resolve, STARTUP_RETRY_MS));
  }
  return false;
}

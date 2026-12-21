import { connect } from "node:net";
import { encode, lines, type Request, type Response } from "../sidecar/protocol.ts";

type Payload = Request extends infer R ? (R extends Request ? Omit<R, "id"> : never) : never;

export function request(path: string, payload: Payload, timeoutMs = 4_000): Promise<Response> {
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

export async function waitForSidecar(path: string, timeoutMs = 8_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await request(path, { type: "ping" }, 800);
      if (response.ok) return true;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
  return false;
}

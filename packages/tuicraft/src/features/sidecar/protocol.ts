import type { AppSpec } from "../spec/schema.ts";

export type Request =
  | { id: string; type: "open"; name: string; app: AppSpec; cwd: string }
  | { id: string; type: "push"; source: string; value: unknown }
  | { id: string; type: "ping" };

export type Response = { id: string; ok: true; detail: string } | { id: string; ok: false; error: string };

export function encode(message: Request | Response): string {
  return `${JSON.stringify(message)}\n`;
}

export function lines(onLine: (line: string) => void): (chunk: Buffer | string) => void {
  let buffer = "";
  return (chunk) => {
    buffer += chunk.toString();
    let index = buffer.indexOf("\n");
    while (index >= 0) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + 1);
      if (line.trim()) onLine(line);
      index = buffer.indexOf("\n");
    }
  };
}

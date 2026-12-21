import type { SourceSpec } from "../spec/schema.ts";

export type SourceStatus = "loading" | "ready" | "error";

export interface SourceState {
  status: SourceStatus;
  value: unknown;
  error?: string | undefined;
  updatedAt: number;
}

export interface SourceContext {
  cwd: string;
  emit: (value: unknown) => void;
  fail: (message: string) => void;
}

export type StopSource = () => void;

export type SourceDriver<S extends SourceSpec = SourceSpec> = (spec: S, context: SourceContext) => StopSource;

export interface SourceHub {
  get(name: string): SourceState | undefined;
  subscribe(name: string, listener: (state: SourceState) => void): () => void;
  push(name: string, value: unknown): boolean;
  stop(): void;
}

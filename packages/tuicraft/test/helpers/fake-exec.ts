import type { Exec, ExecResult, Wait } from "../../src/features/adapters/types.ts";

export interface ExecCall {
  command: string;
  args: string[];
}

export type Responder = (call: ExecCall) => Partial<ExecResult> | undefined;

export function fakeExec(responder: Responder = () => undefined) {
  const calls: ExecCall[] = [];
  const exec: Exec = async (command, args) => {
    const call = { command, args };
    calls.push(call);
    return { stdout: "", stderr: "", code: 0, ...responder(call) };
  };
  return { exec, calls };
}

export const noWait: Wait = async () => undefined;

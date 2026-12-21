import type { SourceContext } from "../../src/features/sources/types.ts";

export interface ProbeEvent {
  kind: "emit" | "fail";
  value: unknown;
}

export function sourceProbe(cwd: string) {
  const events: ProbeEvent[] = [];
  const context: SourceContext = {
    cwd,
    emit: (value) => events.push({ kind: "emit", value }),
    fail: (message) => events.push({ kind: "fail", value: message }),
  };
  const values = () => events.filter((event) => event.kind === "emit").map((event) => event.value);
  const errors = () => events.filter((event) => event.kind === "fail").map((event) => String(event.value));
  return { context, events, values, errors, last: () => events.at(-1) };
}

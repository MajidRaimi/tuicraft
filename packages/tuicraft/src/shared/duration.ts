import { DURATION } from "../features/spec/schema.ts";

const UNIT_MS = { ms: 1, s: 1_000, m: 60_000, h: 3_600_000 } as const;

export function toMs(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const match = DURATION.exec(value);
  if (!match) return fallback;
  const [, amount, unit] = match;
  return Number(amount) * UNIT_MS[unit as keyof typeof UNIT_MS];
}

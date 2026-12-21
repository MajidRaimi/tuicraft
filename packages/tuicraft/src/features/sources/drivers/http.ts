import { toMs } from "../../../shared/duration.ts";
import type { HttpSourceSpec } from "../../spec/schema.ts";
import { decode } from "../decode.ts";
import type { SourceDriver } from "../types.ts";
import { poll } from "./poll.ts";

const DEFAULT_TIMEOUT_MS = 10_000;

async function fetchOnce(spec: HttpSourceSpec, stopped: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(toMs(spec.timeout, DEFAULT_TIMEOUT_MS));
  try {
    const response = await fetch(spec.http, {
      headers: spec.headers ?? {},
      signal: AbortSignal.any([stopped, timeout]),
    });
    const body = await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
    return decode(body, spec.parse);
  } catch (error) {
    if (timeout.aborted) throw new Error(`no answer within ${spec.timeout ?? "10s"}`);
    throw error;
  }
}

export const httpDriver: SourceDriver<HttpSourceSpec> = (spec, context) =>
  poll((signal) => fetchOnce(spec, signal), spec.every ? toMs(spec.every, 5_000) : 0, context);

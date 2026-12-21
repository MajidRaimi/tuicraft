import { errorMessage } from "../../../shared/errors.ts";
import type { SourceContext, StopSource } from "../types.ts";

export type PollTask = (signal: AbortSignal) => Promise<unknown>;

export function poll(task: PollTask, intervalMs: number, context: SourceContext): StopSource {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tick = async () => {
    try {
      const value = await task(controller.signal);
      if (!controller.signal.aborted) context.emit(value);
    } catch (error) {
      if (!controller.signal.aborted) context.fail(errorMessage(error));
    }
    if (!controller.signal.aborted && intervalMs > 0) timer = setTimeout(tick, intervalMs);
  };
  void tick();
  return () => {
    controller.abort();
    if (timer) clearTimeout(timer);
  };
}

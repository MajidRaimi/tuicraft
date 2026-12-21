import { useSyncExternalStore } from "react";
import type { SourceHub, SourceState } from "../sources/types.ts";

export function useSource(hub: SourceHub, name: string | undefined): SourceState | undefined {
  return useSyncExternalStore(
    (onChange) => (name ? hub.subscribe(name, onChange) : () => undefined),
    () => (name ? hub.get(name) : undefined),
  );
}

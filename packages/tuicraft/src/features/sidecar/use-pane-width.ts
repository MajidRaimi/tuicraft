import type { BoxRenderable } from "@opentui/core";
import { type RefObject, useCallback, useRef, useState } from "react";

export interface PaneWidth {
  ref: RefObject<BoxRenderable | null>;
  onSizeChange: () => void;
  width: number;
}

export function usePaneWidth(fallback: number): PaneWidth {
  const ref = useRef<BoxRenderable>(null);
  const [measured, setMeasured] = useState<number>();
  const onSizeChange = useCallback(() => {
    const width = ref.current?.width;
    if (width) setMeasured(width);
  }, []);
  return { ref, onSizeChange, width: measured ?? fallback };
}

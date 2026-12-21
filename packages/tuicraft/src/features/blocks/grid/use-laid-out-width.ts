import type { BoxRenderable } from "@opentui/core";
import { type RefObject, useCallback, useRef, useState } from "react";

export interface LaidOutWidth {
  ref: RefObject<BoxRenderable | null>;
  onSizeChange: () => void;
  width: number;
}

export function useLaidOutWidth(available: number): LaidOutWidth {
  const ref = useRef<BoxRenderable>(null);
  const [measured, setMeasured] = useState(available);
  const onSizeChange = useCallback(() => {
    const width = ref.current?.width;
    if (width) setMeasured(width);
  }, []);
  return { ref, onSizeChange, width: Math.min(measured, available) };
}

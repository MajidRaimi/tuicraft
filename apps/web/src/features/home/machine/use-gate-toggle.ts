"use client";

import { type RefObject, useCallback, useEffect, useState } from "react";
import { setFlag } from "./dom-flags";
import { MOTION, PROJECTION } from "./machine-data";
import { offsetAlong } from "./projection";

export interface GateToggle {
  open: boolean;
  toggle: () => void;
}

export function useGateToggle(root: RefObject<HTMLElement | null>, ready: boolean): GateToggle {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const svg = root.current;
    if (!ready || !svg) return;
    const gate = svg.querySelector<SVGElement>('[data-part="gate"]');
    const [dx, dy] = offsetAlong(PROJECTION, [0, 0, open ? MOTION.gateLift : 0]);
    if (gate) {
      gate.removeAttribute("transform");
      gate.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    const lamp = svg.querySelector('[data-part="gate-lamp"]');
    setFlag(lamp, "data-on", !open);
    setFlag(lamp, "data-blink", !open);
    setFlag(svg.querySelector('[data-part="flow"]'), "data-on", open);
  }, [root, open, ready]);

  const toggle = useCallback(() => setOpen((value) => !value), []);
  return { open, toggle };
}

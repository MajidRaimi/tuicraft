"use client";

import { useState } from "react";

export type Pane = "agent" | "side";

export interface PaneChoice {
  pane: Pane;
  choose: (pane: Pane) => void;
}

export function usePaneChoice(initial: Pane = "side"): PaneChoice {
  const [pane, choose] = useState<Pane>(initial);
  return { pane, choose };
}

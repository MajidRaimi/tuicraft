import type { ModePair } from "../frames";
import { SidecarWindow, SplitWindow } from "./terminal-window";

interface ModeWindowProps {
  pair: ModePair;
  frame: number;
  label: string;
  split?: boolean;
}

export function ModeWindow({ pair, frame, label, split = false }: ModeWindowProps) {
  const Window = split ? SplitWindow : SidecarWindow;
  return (
    <>
      <div className="when-dark">
        <Window set={pair.dark} frame={frame} label={label} />
      </div>
      <div className="when-light">
        <Window set={pair.light} frame={frame} label={label} />
      </div>
    </>
  );
}

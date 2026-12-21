import { IconTerminal2 } from "@tabler/icons-react";
import type { CSSProperties, ReactNode } from "react";
import type { FrameSet } from "../types";
import { TerminalScreen } from "./terminal-screen";

interface WindowChromeProps {
  set: FrameSet;
  title: string;
  fitCols: number;
  children: ReactNode;
}

function WindowChrome({ set, title, fitCols, children }: WindowChromeProps) {
  const style = {
    background: set.background,
    borderColor: set.border,
    "--fit-cols": fitCols,
  } as CSSProperties;
  return (
    <div className="overflow-hidden rounded-[10px] border" style={style}>
      <div
        className="flex items-center gap-2 border-b px-3 py-2 font-mono text-[11px]"
        style={{ borderColor: set.border, color: set.foreground }}
      >
        <IconTerminal2 size={14} stroke={1.75} aria-hidden className="opacity-70" />
        <span className="truncate opacity-80">{title}</span>
        <span className="ml-auto shrink-0 opacity-60">
          {set.themeName} {set.mode}
        </span>
      </div>
      <div className="px-2 py-2 sm:px-3">
        <div className="terminal overflow-x-auto">{children}</div>
      </div>
    </div>
  );
}

interface FrameProps {
  set: FrameSet;
  frame: number;
  label: string;
}

export function SidecarWindow({ set, frame, label }: FrameProps) {
  const captured = set.frames[frame] ?? set.frames[0];
  if (!captured) return null;
  return (
    <WindowChrome set={set} title={`sidecar  ${set.command}`} fitCols={set.cols}>
      <TerminalScreen
        ansi={captured.sidecar}
        cols={set.cols}
        rows={set.rows}
        background={set.background}
        foreground={set.foreground}
        label={label}
      />
    </WindowChrome>
  );
}

export function SplitWindow({ set, frame, label }: FrameProps) {
  const captured = set.frames[frame] ?? set.frames[0];
  const agentCols = set.agentCols ?? 0;
  if (!captured?.agent) return null;
  const divider = Array.from({ length: set.rows }, () => "│").join("\n");
  return (
    <WindowChrome set={set} title="tmux  agent pane | tuicraft sidecar" fitCols={agentCols + 1 + set.cols}>
      <div className="flex">
        <TerminalScreen
          ansi={captured.agent}
          cols={agentCols}
          rows={set.rows}
          background={set.background}
          foreground={set.foreground}
          label={`Agent pane: ${label}`}
        />
        <pre
          aria-hidden
          className="terminal-screen font-mono"
          style={{ "--cols": 1, color: set.border } as CSSProperties}
        >
          {divider}
        </pre>
        <TerminalScreen
          ansi={captured.sidecar}
          cols={set.cols}
          rows={set.rows}
          background={set.background}
          foreground={set.foreground}
          label={`tuicraft sidecar: ${label}`}
        />
      </div>
    </WindowChrome>
  );
}

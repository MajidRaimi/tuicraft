import type { CSSProperties } from "react";
import { TerminalHtml } from "@/shared/terminal/components/terminal-html";
import type { CaptureView, ExampleCapture } from "../example-capture";

interface CaptureWindowProps {
  capture: ExampleCapture;
  title: string;
  label: string;
  compact?: boolean;
}

function ModeView({
  view,
  title,
  label,
  compact,
}: { view: CaptureView } & Omit<CaptureWindowProps, "capture">) {
  const style = {
    "--ex-bg": view.palette.background,
    "--ex-fg": view.palette.foreground,
    "--ex-border": view.border,
  } as CSSProperties;
  return (
    <div className={`ex-window when-${view.mode}`} style={style}>
      <div className="ex-window-bar">
        <span className="ex-window-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="ex-window-title">
          tuicraft <span aria-hidden="true">·</span> <bdi>{title}</bdi>
        </span>
      </div>
      <div className="ex-window-body">
        <TerminalHtml
          html={view.screen.html}
          cols={view.screen.cols}
          palette={view.palette}
          label={label}
          scrollable={!compact}
        />
      </div>
    </div>
  );
}

export function CaptureWindow({ capture, title, label, compact = false }: CaptureWindowProps) {
  return (
    <div className="ex-shot" data-compact={compact ? "" : undefined}>
      {capture.views.map((view) => (
        <ModeView key={view.mode} view={view} title={title} label={label} compact={compact} />
      ))}
    </div>
  );
}

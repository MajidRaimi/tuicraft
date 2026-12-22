import type { CSSProperties } from "react";
import { PlayPauseIcon } from "@/shared/ui/play-pause-icon";
import type { FilmSpan } from "./film-script";
import type { Chapter } from "./replay-script";

export type ReplayMode = "replay" | "film";

interface ReplayControlsProps {
  mode: ReplayMode;
  playing: boolean;
  chapters: readonly Chapter[];
  spans: readonly FilmSpan[];
  current: number;
  onToggle: () => void;
  onJump: (frame: number) => void;
}

function spanStyle(span: FilmSpan | undefined): CSSProperties | undefined {
  if (!span) return undefined;
  return { "--from": span.from, "--to": span.to } as CSSProperties;
}

function PlayButton({ playing, onToggle }: Pick<ReplayControlsProps, "playing" | "onToggle">) {
  return (
    <button
      type="button"
      className="hero-play"
      onClick={onToggle}
      aria-label={playing ? "Pause the replay" : "Play the replay"}
    >
      <PlayPauseIcon playing={playing} />
      <span>{playing ? "Pause" : "Play"}</span>
    </button>
  );
}

function ScrollHint() {
  return (
    <span className="film-hint" aria-hidden="true">
      <span className="film-hint-wheel" />
      Scroll
    </span>
  );
}

export function ReplayControls({
  mode,
  playing,
  chapters,
  spans,
  current,
  onToggle,
  onJump,
}: ReplayControlsProps) {
  return (
    <div className="hero-controls" data-mode={mode}>
      {mode === "film" ? <ScrollHint /> : <PlayButton playing={playing} onToggle={onToggle} />}
      <ol className="hero-chapters">
        {chapters.map((chapter, index) => (
          <li key={chapter.start}>
            <button
              type="button"
              onClick={() => onJump(chapter.start)}
              aria-current={index === current ? "step" : undefined}
              style={mode === "film" ? spanStyle(spans[index]) : undefined}
            >
              {chapter.caption}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

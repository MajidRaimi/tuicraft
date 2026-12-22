import { type Ref, useMemo } from "react";
import type { FilmSpan } from "./film-script";
import { ReplayControls, type ReplayMode } from "./replay-controls";
import { chapterAt, chaptersOf } from "./replay-script";
import type { HeroRun } from "./types";

interface HeroChaptersProps {
  runs: readonly HeroRun[];
  selected: number;
  frame: number;
  chapter: number | null;
  mode: ReplayMode;
  spans: readonly FilmSpan[];
  playing: boolean;
  railRef: Ref<HTMLDivElement>;
  onToggle: () => void;
  onJump: (frame: number) => void;
}

const NO_SPANS: readonly FilmSpan[] = [];

export function HeroChapters({
  runs,
  selected,
  frame,
  chapter,
  mode,
  spans,
  playing,
  railRef,
  onToggle,
  onJump,
}: HeroChaptersProps) {
  const chapterSets = useMemo(() => runs.map((run) => chaptersOf(run.reel.frames)), [runs]);
  return (
    <div className="hero-rail" ref={railRef}>
      {runs.map((run, index) => {
        const active = index === selected;
        const chapters = chapterSets[index] ?? [];
        return (
          <div
            key={run.id}
            className="hero-rail-run"
            data-active={active || undefined}
            aria-hidden={active ? undefined : true}
            inert={!active}
          >
            <ReplayControls
              mode={mode}
              playing={playing}
              chapters={chapters}
              spans={active ? spans : NO_SPANS}
              current={active ? (chapter ?? chapterAt(chapters, frame)) : -1}
              onToggle={onToggle}
              onJump={onJump}
            />
          </div>
        );
      })}
    </div>
  );
}

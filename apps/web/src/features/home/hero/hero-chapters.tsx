import { useMemo } from "react";
import { ReplayControls } from "./replay-controls";
import { type Chapter, chapterAt, chaptersOf } from "./replay-script";
import type { HeroRun } from "./types";

interface ReplayHandlers {
  playing: boolean;
  onToggle: () => void;
  onJump: (frame: number) => void;
}

interface HeroCaptionProps extends ReplayHandlers {
  runs: readonly HeroRun[];
  selected: number;
  frame: number;
}

interface RunCaptionProps extends ReplayHandlers {
  run: HeroRun;
  chapters: readonly Chapter[];
  active: boolean;
  frame: number;
}

function RunCaption({ run, chapters, active, frame, playing, onToggle, onJump }: RunCaptionProps) {
  return (
    <div
      className="hero-caption-run"
      data-active={active || undefined}
      aria-hidden={active ? undefined : true}
      inert={!active}
    >
      <ReplayControls
        playing={playing}
        chapters={chapters}
        current={active ? chapterAt(chapters, frame) : -1}
        onToggle={onToggle}
        onJump={onJump}
      />
      <p className="shot-caption">
        <span className="cap-index">Fig 1</span>
        <span>{run.note}</span>
      </p>
    </div>
  );
}

export function HeroCaption({ runs, selected, frame, playing, onToggle, onJump }: HeroCaptionProps) {
  const chapterSets = useMemo(() => runs.map((run) => chaptersOf(run.reel.frames)), [runs]);
  return (
    <figcaption className="hero-caption">
      {runs.map((run, index) => (
        <RunCaption
          key={run.id}
          run={run}
          chapters={chapterSets[index] ?? []}
          active={index === selected}
          frame={frame}
          playing={playing}
          onToggle={onToggle}
          onJump={onJump}
        />
      ))}
    </figcaption>
  );
}

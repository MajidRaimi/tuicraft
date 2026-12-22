import type { HeroRun } from "./types";

interface HeroNotesProps {
  runs: readonly HeroRun[];
  selected: number;
}

export function HeroNotes({ runs, selected }: HeroNotesProps) {
  return (
    <figcaption className="hero-notes">
      {runs.map((run, index) => (
        <p
          key={run.id}
          className="shot-caption hero-note"
          data-active={index === selected || undefined}
          aria-hidden={index === selected ? undefined : true}
        >
          <span className="cap-index">Fig 1</span>
          <span>{run.note}</span>
        </p>
      ))}
    </figcaption>
  );
}

import { PlayPauseIcon } from "@/shared/ui/play-pause-icon";
import type { Chapter } from "./replay-script";

interface ReplayControlsProps {
  playing: boolean;
  chapters: readonly Chapter[];
  current: number;
  onToggle: () => void;
  onJump: (frame: number) => void;
}

export function ReplayControls({ playing, chapters, current, onToggle, onJump }: ReplayControlsProps) {
  return (
    <div className="hero-controls">
      <button
        type="button"
        className="hero-play"
        onClick={onToggle}
        aria-label={playing ? "Pause the replay" : "Play the replay"}
      >
        <PlayPauseIcon playing={playing} />
        <span>{playing ? "Pause" : "Play"}</span>
      </button>
      <ol className="hero-chapters">
        {chapters.map((chapter, index) => (
          <li key={chapter.start}>
            <button
              type="button"
              onClick={() => onJump(chapter.start)}
              aria-current={index === current ? "step" : undefined}
            >
              {chapter.caption}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

"use client";

import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";
import { type ReactNode, useMemo } from "react";
import { useFramePlayback } from "../hooks/use-frame-playback";

export interface PlayerFrame {
  id: string;
  caption: string;
  hold: number;
  node: ReactNode;
}

interface Chapter {
  caption: string;
  start: number;
}

interface FramePlayerProps {
  frames: PlayerFrame[];
  label: string;
}

function chaptersOf(frames: PlayerFrame[]): Chapter[] {
  return frames.reduce<Chapter[]>((chapters, frame, start) => {
    if (chapters.at(-1)?.caption !== frame.caption) chapters.push({ caption: frame.caption, start });
    return chapters;
  }, []);
}

function activeChapter(chapters: Chapter[], index: number): number {
  return chapters.findLastIndex((chapter) => chapter.start <= index);
}

export function FramePlayer({ frames, label }: FramePlayerProps) {
  const holds = useMemo(() => frames.map((frame) => frame.hold), [frames]);
  const { index, playing, select, toggle } = useFramePlayback(holds);
  const chapters = useMemo(() => chaptersOf(frames), [frames]);
  const current = activeChapter(chapters, index);

  return (
    <figure aria-label={label}>
      <div className="grid grid-cols-[minmax(0,1fr)]">
        {frames.map((frame, frameIndex) => (
          <div
            key={frame.id}
            className={`min-w-0 [grid-area:1/1] ${frameIndex === index ? "visible" : "invisible"}`}
            aria-hidden={frameIndex !== index}
          >
            {frame.node}
          </div>
        ))}
      </div>
      <figcaption className="mt-4 flex flex-col gap-3 md:flex-row md:items-start md:gap-5">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause the recording" : "Play the recording"}
          className="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded-md border border-line px-3 text-xs text-soft transition-colors hover:border-ink hover:text-ink"
        >
          {playing ? (
            <IconPlayerPauseFilled size={14} aria-hidden />
          ) : (
            <IconPlayerPlayFilled size={14} aria-hidden />
          )}
          {playing ? "Pause" : "Play"}
        </button>
        <ol className="grid flex-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {chapters.map((chapter, chapterIndex) => (
            <li key={chapter.start}>
              <button
                type="button"
                onClick={() => select(chapter.start)}
                aria-current={chapterIndex === current ? "step" : undefined}
                className={`w-full border-t-2 pt-2 text-left text-xs leading-relaxed transition-colors ${
                  chapterIndex === current
                    ? "border-spark text-ink"
                    : "border-line text-muted hover:border-soft hover:text-soft"
                }`}
              >
                {chapter.caption}
              </button>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}

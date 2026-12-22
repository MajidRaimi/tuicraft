"use client";

import { type KeyboardEvent, type ReactNode, useRef } from "react";
import { useInView } from "@/shared/hooks/use-in-view";
import { useSvgMarkup } from "@/shared/hooks/use-svg-markup";
import { PlayPauseIcon } from "@/shared/ui/play-pause-icon";
import { RawHtml } from "@/shared/ui/raw-html";
import { STAGE_NAMES, STAGE_READOUTS, useStageStore } from "./stage-store";
import { FINAL_STAGE } from "./timeline";
import { useMachineLoop } from "./use-machine-loop";

const MACHINE_ART_URL = "/art/machine.svg";
const ARROW_STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

interface MachineFigureProps {
  legend: ReactNode;
}

export function MachineFigure({ legend }: MachineFigureProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const markup = useSvgMarkup(MACHINE_ART_URL);
  const visible = useInView(stageRef, { rootMargin: "80px 0px" });
  const { jump, running, paused, still, togglePaused } = useMachineLoop({
    stageRef,
    visible,
    ready: markup !== null,
  });
  const stage = useStageStore((state) => state.stage);
  const readout = STAGE_READOUTS[stage] ?? STAGE_READOUTS[FINAL_STAGE];

  const onKeyDown = (index: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.min(FINAL_STAGE, Math.max(0, index + step));
    jump(next);
    buttons.current[next]?.focus();
  };

  return (
    <figure className="plate iso" id="machine" data-running={running || undefined}>
      <div className="plate-corners" aria-hidden="true">
        <span className="pc pc-fig">Fig 2</span>
        <span className="pc pc-title">The loop, as a machine</span>
      </div>
      <div ref={stageRef} className="machine-stage">
        <div
          className="machine-art"
          role="img"
          aria-label="An isometric bench machine that explains tuicraft."
        >
          {markup ? <RawHtml html={markup} /> : null}
        </div>
      </div>
      <div className="plate-foot">
        <div className="plate-controls">
          {still ? null : (
            <button
              type="button"
              className="hero-play"
              onClick={togglePaused}
              aria-label={paused ? "Play the loop" : "Pause the loop"}
            >
              <PlayPauseIcon playing={!paused} />
              <span>{paused ? "Play" : "Pause"}</span>
            </button>
          )}
          <fieldset className="stages">
            <legend className="sr-only">
              Stages of the loop. Choosing one holds the figure there. Left and right arrow keys step through
              them.
            </legend>
            {STAGE_NAMES.map((name, index) => (
              <button
                key={name}
                type="button"
                aria-pressed={index === stage}
                ref={(element) => {
                  buttons.current[index] = element;
                }}
                onClick={() => jump(index)}
                onKeyDown={onKeyDown(index)}
              >
                {name}
              </button>
            ))}
          </fieldset>
        </div>
        <p className="readout">
          <span className="ro-key">{readout?.key}</span>
          <span className="ro-val">{readout?.value}</span>
        </p>
      </div>
      {legend}
    </figure>
  );
}

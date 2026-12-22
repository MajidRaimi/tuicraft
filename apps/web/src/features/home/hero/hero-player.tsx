"use client";

import { type CSSProperties, type ReactNode, useMemo, useRef } from "react";
import { useInView } from "@/shared/hooks/use-in-view";
import { TerminalHtml } from "@/shared/terminal/components/terminal-html";
import { WindowChrome } from "../window/window-chrome";
import { PaneSwitch } from "./pane-switch";
import { ReplayControls } from "./replay-controls";
import { chapterAt, chaptersOf } from "./replay-script";
import type { HeroFrame, HeroReel, HeroView } from "./types";
import { useHeroReplay } from "./use-hero-replay";
import { usePaneChoice } from "./use-pane-choice";

interface HeroPlayerProps {
  reel: HeroReel;
  caption: ReactNode;
}

const BLANK_ROW = '<span class="tl"> </span>';

function screenHtml(rows: readonly string[], indices: readonly number[], rowCount: number): string {
  const lines = indices.map((index) => rows[index] ?? BLANK_ROW);
  while (lines.length < rowCount) lines.push(BLANK_ROW);
  return lines.join("");
}

function AnswerFlash({ flash }: { flash: HeroView["flash"] }) {
  if (!flash) return null;
  return (
    <span
      key={`${flash.from}-${flash.to}`}
      className="hero-flash"
      aria-hidden="true"
      style={{ "--from": flash.from, "--to": flash.to } as CSSProperties}
    />
  );
}

interface SplitViewProps {
  reel: HeroReel;
  frame: HeroFrame;
  view: HeroView;
  shownPane: string;
}

function SplitView({ reel, frame, view, shownPane }: SplitViewProps) {
  const hasSide = frame.sidecarCols > 0;
  const columns = hasSide ? `${frame.agentCols}fr 1px ${frame.sidecarCols}fr` : "1fr";
  return (
    <div
      className="split"
      data-pane={shownPane}
      data-side={view.sidecarIn ? "in" : "out"}
      style={{ "--split-columns": columns, background: reel.sidecarPalette.background } as CSSProperties}
    >
      <div className="split-pane split-agent" style={{ background: reel.agentPalette.background }}>
        <TerminalHtml
          className="hero-term"
          html={screenHtml(reel.rows, frame.agent, reel.rowCount)}
          cols={frame.agentCols}
          palette={reel.agentPalette}
          label={`${reel.agentLabel} pane: ${frame.caption}`}
          scrollable
        >
          <AnswerFlash flash={view.flash} />
        </TerminalHtml>
      </div>
      {hasSide ? (
        <>
          <div className="split-rule" aria-hidden="true" />
          <div className="split-pane split-side">
            <TerminalHtml
              className="hero-term"
              html={screenHtml(reel.rows, frame.sidecar, reel.rowCount)}
              cols={frame.sidecarCols}
              palette={reel.sidecarPalette}
              label={`tuicraft sidecar: ${frame.caption}`}
              scrollable
            />
            <span className="hero-key" data-visible={view.keyVisible || undefined} aria-hidden="true">
              <kbd data-down={view.keyDown || undefined}>Y</kbd>
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function HeroPlayer({ reel, caption }: HeroPlayerProps) {
  const figure = useRef<HTMLElement>(null);
  const inView = useInView(figure, { rootMargin: "60px 0px" });
  const { view, playing, toggle, jumpTo } = useHeroReplay(reel, inView);
  const { pane, choose } = usePaneChoice();
  const chapters = useMemo(() => chaptersOf(reel.frames), [reel.frames]);
  const frame = reel.frames[view.frame] ?? reel.frames[reel.poster];
  if (!frame) return null;
  const shownPane = frame.sidecarCols > 0 ? pane : "agent";

  return (
    <figure ref={figure} className="hero-shot">
      <PaneSwitch agentLabel={reel.agentLabel} shown={shownPane} onChoose={choose} />
      <WindowChrome
        className="hero-window"
        title={
          <>
            <span>{reel.agentLabel}</span>
            <span className="wt-sep" aria-hidden="true" />
            <span className="wt-side">tuicraft</span>
          </>
        }
      >
        <SplitView reel={reel} frame={frame} view={view} shownPane={shownPane} />
      </WindowChrome>
      <figcaption className="hero-caption">
        <ReplayControls
          playing={playing}
          chapters={chapters}
          current={chapterAt(chapters, view.frame)}
          onToggle={toggle}
          onJump={jumpTo}
        />
        <p className="shot-caption">
          <span className="cap-index">Fig 1</span>
          <span>{caption}</span>
        </p>
      </figcaption>
    </figure>
  );
}

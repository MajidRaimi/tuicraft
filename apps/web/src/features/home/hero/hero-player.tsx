"use client";

import { type CSSProperties, useId, useMemo, useRef } from "react";
import { useInView } from "@/shared/hooks/use-in-view";
import { TerminalHtml } from "@/shared/terminal/components/terminal-html";
import { WindowChrome } from "../window/window-chrome";
import { HeroChapters } from "./hero-chapters";
import { HeroNotes } from "./hero-notes";
import { PaneSwitch } from "./pane-switch";
import { settledView } from "./replay-script";
import { RunTabs, runTabId } from "./run-tabs";
import type { HeroFrame, HeroReel, HeroRun, HeroView } from "./types";
import { useFilmCapable, useHeroFilm } from "./use-hero-film";
import { useHeroReplay } from "./use-hero-replay";
import { usePaneChoice } from "./use-pane-choice";

interface HeroPlayerProps {
  runs: readonly HeroRun[];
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

export function HeroPlayer({ runs }: HeroPlayerProps) {
  const figure = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const lift = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const inView = useInView(figure, { rootMargin: "60px 0px" });
  const reels = useMemo(() => runs.map((run) => run.reel), [runs]);
  const filmCapable = useFilmCapable();
  const replay = useHeroReplay(reels, inView, !filmCapable);
  const run = runs[replay.run] ?? runs[0];
  const film = useHeroFilm({ track, stage, lift, rail }, run?.reel);
  const { pane, choose: choosePane } = usePaneChoice();
  const reel = run?.reel;
  if (!run || !reel) return null;
  const view = film.view ?? (filmCapable ? settledView(reel.poster) : replay.view);
  const frame = reel.frames[view.frame] ?? reel.frames[reel.poster];
  if (!frame) return null;
  const shownPane = frame.sidecarCols > 0 ? pane : "agent";
  const jump = (target: number) => {
    if (!film.seek(target)) replay.jumpTo(target);
  };

  return (
    <figure ref={figure} className="hero-shot">
      <div ref={track} className="hero-track">
        <div ref={stage} className="hero-stage">
          <div className="hero-bar">
            <RunTabs runs={runs} selected={replay.run} panelId={panelId} onSelect={replay.choose} />
            <PaneSwitch shown={shownPane} onChoose={choosePane} />
          </div>
          <div id={panelId} role="tabpanel" aria-labelledby={runTabId(run)}>
            <div ref={lift} className="hero-lift">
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
            </div>
          </div>
          <HeroChapters
            runs={runs}
            selected={replay.run}
            frame={view.frame}
            chapter={film.chapter}
            mode={film.capable ? "film" : "replay"}
            spans={film.spans}
            playing={replay.playing}
            railRef={rail}
            onToggle={replay.toggle}
            onJump={jump}
          />
        </div>
      </div>
      <HeroNotes runs={runs} selected={replay.run} />
    </figure>
  );
}

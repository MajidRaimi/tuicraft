import Link from "next/link";
import { TerminalHtml } from "@/shared/terminal/components/terminal-html";
import { loadFrameSet } from "@/shared/terminal/frames";
import { renderScreen, themeLabelOf } from "@/shared/terminal/render-html";
import type { FrameSet } from "@/shared/terminal/types";
import { CommandChip } from "@/shared/ui/command-chip";
import { WindowChrome } from "../window/window-chrome";
import { SCENES, type Scene } from "./scene-content";
import { SceneTabs } from "./scene-tabs";

function SceneFrames({ set, title }: { set: FrameSet; title: string }) {
  const palette = { background: set.background, foreground: set.foreground };
  const screens = set.frames.map((frame, number) => ({
    id: `${set.id}-frame-${number}`,
    screen: renderScreen(frame.sidecar, {
      cols: set.cols,
      palette,
      label: themeLabelOf(set),
      trimBlank: true,
    }),
  }));
  return (
    <div
      className="scene-frames"
      data-loop={screens.length > 1 || undefined}
      style={{ background: set.background }}
    >
      {screens.map((screen, index) => (
        <div key={screen.id} className="scene-frame" aria-hidden={index > 0 || undefined}>
          <TerminalHtml
            html={screen.screen.html}
            cols={screen.screen.cols}
            palette={palette}
            label={`${title}: the tuicraft sidecar, captured.`}
            scrollable={index === 0}
          />
        </div>
      ))}
    </div>
  );
}

function ScenePanel({ scene }: { scene: Scene }) {
  const set = loadFrameSet(`${scene.frames}-dark`);
  return (
    <article className="scene">
      <div className="scene-copy">
        <h3>{scene.title}</h3>
        <p>{scene.body}</p>
        {scene.needs ? (
          <p className="needs">
            <span>Needs</span>
            <span>{scene.needs}</span>
          </p>
        ) : null}
        <CommandChip commands={[scene.command]} label={`${scene.tab} command`} />
      </div>
      <figure className="scene-shot">
        <WindowChrome className="window-scene" title={`tuicraft · ${scene.tab}`}>
          <SceneFrames set={set} title={scene.tab} />
        </WindowChrome>
        <figcaption className="shot-caption">
          <span className="cap-index">Fig 3</span>
          <span>{scene.caption}</span>
        </figcaption>
      </figure>
    </article>
  );
}

export function Scenes() {
  return (
    <section className="scenes" id="scenes" aria-labelledby="scenes-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="scenes-title">What your agent can put in the pane.</h2>
          <p className="section-intro">
            Each of these is a real example app in the repository, captured from the real sidecar. To try one,
            copy it from <code>packages/tuicraft/examples</code> into your project's{" "}
            <code>.tuicraft/apps/</code> and open it by name.
          </p>
        </div>
        <SceneTabs
          tabs={SCENES.map((scene) => ({ id: scene.id, label: scene.tab }))}
          panels={SCENES.map((scene) => <ScenePanel key={scene.id} scene={scene} />)}
        />
        <p className="more">
          More in the repo: a git dashboard, a test watcher, and every Rex session as a live tree.{" "}
          <Link href="/examples/">See all nine examples</Link>
        </p>
      </div>
    </section>
  );
}

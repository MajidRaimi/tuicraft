import { TerminalHtml } from "@/shared/terminal/components/terminal-html";
import { Reveal } from "@/shared/ui/reveal";
import { posterSidecar } from "../hero/hero-source";
import { WindowChrome } from "../window/window-chrome";

const POINTS = [
  {
    title: "See the plan before the work starts.",
    body: "For anything with three or more steps, the tuicraft skill tells the agent to open the plan first and update it as each step starts, finishes or fails.",
  },
  {
    title: "Follow its reasoning.",
    body: "When the agent lays its options out as a table and a codebase out as a tree, you can see how it got to its answer and catch a wrong turn early.",
  },
] as const;

const DETAIL_FALLBACK_ROWS = 16;

function PosterDetail() {
  const { screen, palette } = posterSidecar(DETAIL_FALLBACK_ROWS);
  return (
    <div className="window-body" style={{ background: palette.background }}>
      <TerminalHtml
        html={screen.html}
        cols={screen.cols}
        palette={palette}
        label="The top of the tuicraft sidecar from the same run: the app title and the live plan."
        scrollable
      />
    </div>
  );
}

export function Moment() {
  return (
    <section className="moment" aria-labelledby="moment-title">
      <div className="wrap moment-grid">
        <div className="moment-copy">
          <h2 id="moment-title">Look right to see where it stands.</h2>
          <p className="body-lg">
            With tuicraft, the agent writes a small app and opens it beside itself. Its plan shows as a list
            with a spinner on the current step, failing tests sit in a table, and the question it needs
            answered comes with two buttons. You glance over when you want to know where things are, and keep
            working when you don't.
          </p>
        </div>
        <Reveal as="figure" className="moment-shot">
          <WindowChrome className="window-flat" title="tuicraft">
            <PosterDetail />
          </WindowChrome>
          <figcaption className="shot-caption">
            <span className="cap-index">Fig 1, detail</span>
            <span>The top of the same sidecar, from the last frame of the run.</span>
          </figcaption>
        </Reveal>
        <ul className="points">
          {POINTS.map((point) => (
            <li key={point.title}>
              <h3>{point.title}</h3>
              <p>{point.body}</p>
            </li>
          ))}
          <li>
            <h3>Answer where you are looking.</h3>
            <p>
              Press <kbd>Y</kbd>, pick an option or type a line. It reaches the session as your next message,
              and the agent waits for it before going on.
            </p>
          </li>
        </ul>
      </div>
    </section>
  );
}

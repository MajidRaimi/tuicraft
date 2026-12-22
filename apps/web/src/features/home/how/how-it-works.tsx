import { MachineFigure } from "../machine/machine-figure";
import { StepCard } from "../machine/step-card";
import { CodeSample } from "./code-sample";

const APP_YAML = `title: Auth rollout
sources:
  steps:
    push:
      - { title: Read the current auth flow, status: done }
      - { title: Add the OAuth provider, status: active }
      - { title: Migrate existing sessions, status: todo }
layout:
  - steps: { bind: steps }
  - approve:
      prompt: Ship phase 2?
      send: Ship phase 2 and report when it is live.
      reject: Hold phase 2 and wait for my next message.
      approveLabel: Ship
      rejectLabel: Hold`;

const OPEN_SESSION = `$ tuicraft open plan
opened "Auth rollout", waiting for approval in the sidecar`;

const PUSH_SESSION = `$ tuicraft push steps '[{"title":"Add the OAuth provider","status":"done"}, ...]'
updated steps in 1 app`;

function Legend() {
  return (
    <ul className="legend" aria-hidden="true">
      <li>
        <i className="lg lg-agent" />
        Agent console: its transcript keeps scrolling
      </li>
      <li>
        <i className="lg lg-gate" />
        Trust gate: shut until you press <kbd>Y</kbd>
      </li>
      <li>
        <i className="lg lg-spark" />
        The spark: your answer, travelling back
      </li>
    </ul>
  );
}

export function HowItWorks() {
  return (
    <section className="how" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="how-title">
            One YAML file, one command, <span className="tone">and it stays live.</span>
          </h2>
        </div>
        <MachineFigure legend={<Legend />} />
        <ol className="steps">
          <StepCard stages={[0]} title="The agent writes the app.">
            <p>
              An app is a title, some named sources of live data, and a layout of blocks bound to them. The
              skill teaches your agent the format, and you can write one by hand. If anything is wrong, the
              CLI names the exact spot (<code>layout[2].table.columns</code>) and opens nothing.
            </p>
            <CodeSample source={APP_YAML} language="yaml" label="An example app in YAML" />
          </StepCard>
          <StepCard stages={[1, 2]} title="It opens beside the session.">
            <p>
              <code>tuicraft open</code> splits the agent's pane to the right and leaves focus where it was.
              If the app runs commands or can send text to the agent, you approve it once in the sidecar
              first.
            </p>
            <CodeSample source={OPEN_SESSION} language="session" label="Opening the app" />
          </StepCard>
          <StepCard stages={[3, 4]} title="It stays current and answers back.">
            <p>
              Commands rerun on their timer, files are watched, and logs stream in as lines arrive. The agent
              pushes progress with one command. Your answers are typed into the agent's pane.
            </p>
            <CodeSample source={PUSH_SESSION} language="session" label="Pushing progress to the app" />
          </StepCard>
        </ol>
      </div>
    </section>
  );
}

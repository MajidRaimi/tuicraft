import { findExample } from "@/shared/content/examples";
import { ModeWindow } from "@/shared/terminal/components/mode-window";
import { loadModePair } from "@/shared/terminal/frames";
import { CodeBlock } from "@/shared/ui/code-block";
import { Section } from "@/shared/ui/section";

const STEPS = [
  {
    title: "Describe the app",
    body: "Blocks go in layout. Live values go in sources: a command on a timer, a file, a URL, a log stream, or a value the agent pushes.",
  },
  {
    title: "Open it beside the session",
    body: "tuicraft open splits the agent's pane in Rex or tmux and renders the app with OpenTUI, in the terminal's light or dark mode.",
  },
  {
    title: "Answer from the pane",
    body: "Approve, choose, multi-select, input and checklist blocks type your answer into the agent's pane, then check the pane to confirm it arrived.",
  },
] as const;

export function HowItWorks() {
  const plan = findExample("plan");
  const frames = loadModePair("hero");
  return (
    <Section
      id="how-it-works"
      title="One YAML file becomes a pane you can answer from"
      intro="This is packages/tuicraft/examples/plan.yaml, next to what it renders after one tuicraft push."
      className="py-20"
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        <div className="min-w-0">
          <ol className="space-y-6">
            {STEPS.map((step, index) => (
              <li key={step.title} className="grid grid-cols-[2.25rem_1fr] gap-x-3">
                <span className="text-sm font-bold text-spark-text tabular-nums">0{index + 1}</span>
                <div>
                  <h3 className="font-bold">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          {plan ? <CodeBlock code={plan.source} language="yaml" title={plan.path} className="mt-10" /> : null}
        </div>
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <ModeWindow pair={frames} frame={4} label="The plan app after the agent pushed a step update" />
        </div>
      </div>
    </Section>
  );
}

import type { LeafProps } from "../../spec/schema.ts";
import { spin } from "../spinner.ts";
import type { LeafBlock } from "../types.ts";

type Step = NonNullable<LeafProps<"steps">["items"]>[number];

function asSteps(value: unknown): Step[] {
  return Array.isArray(value) ? (value as Step[]).filter((s) => s && typeof s.title === "string") : [];
}

export const Steps: LeafBlock<"steps"> = ({ props, data, context }) => {
  const { tokens } = context.theme;
  const steps = props.items ?? asSteps(data);
  const done = steps.filter((s) => s.status === "done").length;
  const marks: Record<Step["status"], [string, string]> = {
    done: ["✓", tokens.success],
    active: [spin(context.tick), tokens.working],
    todo: ["○", tokens.textFaint],
    failed: ["✕", tokens.danger],
    skipped: ["–", tokens.textFaint],
  };
  return (
    <box flexDirection="column">
      <text fg={tokens.textMuted}>{`${done}/${steps.length} done`}</text>
      {steps.map((step, index) => {
        const [mark, color] = marks[step.status];
        const last = index === steps.length - 1;
        return (
          <box key={step.title} flexDirection="column">
            <text>
              <span fg={tokens.connector}>{last ? "╰─ " : "├─ "}</span>
              <span fg={color}>{`${mark} `}</span>
              <span fg={step.status === "todo" ? tokens.textMuted : tokens.textStrong}>{step.title}</span>
            </text>
            {step.detail ? (
              <text>
                <span fg={tokens.connector}>{last ? "     " : "│    "}</span>
                <span fg={tokens.textMuted}>{step.detail}</span>
              </text>
            ) : null}
          </box>
        );
      })}
    </box>
  );
};

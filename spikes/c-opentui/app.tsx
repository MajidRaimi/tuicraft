import React, { useEffect, useState } from "react";
import { createCliRenderer } from "@opentui/core";
import { createRoot, useKeyboard } from "@opentui/react";
import { stepsAt, sessionRows, onEvery, type Step, type SessionRow } from "../shared/demo.ts";

const T = {
  accent: "#8B5CFF",
  accentSoft: "#A98BFF",
  good: "#D7FF3A",
  text: "#b4b4b4",
  bright: "#f4f4f4",
  dim: "#6c6c6c",
  border: "#3a3a3a",
  info: "#7A8CFF",
};
const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

function useTick(ms: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => onEvery(ms, () => setTick((t) => t + 1)), [ms]);
  return tick;
}

function Steps({ steps, tick }: { steps: Step[]; tick: number }) {
  return (
    <box flexDirection="column">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const icon = step.status === "done" ? "✓" : step.status === "active" ? SPIN[tick % SPIN.length] : "○";
        const color = step.status === "done" ? T.good : step.status === "active" ? T.accentSoft : T.dim;
        return (
          <box key={step.title} flexDirection="row">
            <text fg={T.accent}>{last ? "╰─ " : "├─ "}</text>
            <text fg={color}>{`${icon} `}</text>
            <text fg={step.status === "todo" ? T.dim : T.bright}>{step.title}</text>
          </box>
        );
      })}
    </box>
  );
}

function Table({ rows }: { rows: SessionRow[] }) {
  const width = Math.max(8, ...rows.map((r) => r.project.length + 1));
  return (
    <box flexDirection="column">
      <text fg={T.dim}>{`${"Project".padEnd(width)} Tabs`}</text>
      {rows.map((r) => (
        <box key={r.project} flexDirection="row">
          <text fg={T.text}>{r.project.padEnd(width)}</text>
          <text fg={T.accentSoft}>{` ${r.tabs}`}</text>
        </box>
      ))}
    </box>
  );
}

function App() {
  const tick = useTick(110);
  const [progress, setProgress] = useState(0);
  const [rows, setRows] = useState<SessionRow[]>([]);
  const [choice, setChoice] = useState<boolean | null>(null);
  useEffect(() => onEvery(3000, () => setProgress((p) => p + 1)), []);
  useEffect(() => onEvery(4000, () => void sessionRows().then(setRows, () => undefined)), []);
  useKeyboard((key) => {
    if (key.name === "y") setChoice(true);
    if (key.name === "n") setChoice(false);
  });
  const answer = choice === null ? "Press Y or N" : `Sent to agent: ${choice ? "Approved phase 2" : "Hold phase 2"}`;
  return (
    <box flexDirection="column" padding={1} gap={1}>
      <text fg={T.accentSoft}><strong>C · OpenTUI (React)</strong></text>
      <box border borderStyle="rounded" borderColor={T.info} title="ℹ Auth rollout" titleColor={T.info} paddingX={1}>
        <text fg={T.text}>Steps advance every 3s (agent push). The table is live from rex.</text>
      </box>
      <box flexDirection="row" gap={2}>
        <box border borderStyle="rounded" borderColor={T.border} title="Plan" titleColor={T.accentSoft} paddingX={1} flexGrow={1}>
          <Steps steps={stepsAt(progress)} tick={tick} />
        </box>
        <box border borderStyle="rounded" borderColor={T.border} title="Rex sessions" titleColor={T.accentSoft} paddingX={1} flexGrow={1}>
          <Table rows={rows} />
        </box>
      </box>
      <box flexDirection="row" gap={1}>
        <text fg={T.bright}><strong>Ship phase 2?</strong></text>
        <text fg={choice === true ? T.bright : T.dim} bg={choice === true ? T.accent : undefined}>{" Y  Ship "}</text>
        <text fg={choice === false ? T.bright : T.dim} bg={choice === false ? T.accent : undefined}>{" N  Hold "}</text>
      </box>
      <text fg={T.good}>{`● ${answer}`}</text>
    </box>
  );
}

const renderer = await createCliRenderer({ exitOnCtrlC: true });
createRoot(renderer).render(<App />);

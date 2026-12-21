import React, { useEffect, useState } from "react";
import { render, Box, Text, useInput } from "ink";
import { stepsAt, sessionRows, onEvery, type Step, type SessionRow } from "../shared/demo.ts";

const T = {
  accent: "#8B5CFF",
  accentSoft: "#A98BFF",
  good: "#D7FF3A",
  text: "#b4b4b4",
  bright: "#f4f4f4",
  dim: "#6c6c6c",
  border: "#2f2f2f",
  info: "#7A8CFF",
};
const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

function useTick(ms: number) {
  const [tick, setTick] = useState(0);
  useEffect(() => onEvery(ms, () => setTick((t) => t + 1)), [ms]);
  return tick;
}

function Callout({ title, children }: { title: string; children: string }) {
  return (
    <Box borderStyle="round" borderColor={T.info} paddingX={1} flexDirection="column">
      <Text color={T.info} bold>ℹ {title}</Text>
      <Text color={T.text}>{children}</Text>
    </Box>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box borderStyle="round" borderColor={T.border} paddingX={1} flexDirection="column" flexGrow={1}>
      <Text color={T.accentSoft} bold>{title}</Text>
      {children}
    </Box>
  );
}

function Steps({ steps, tick }: { steps: Step[]; tick: number }) {
  return (
    <Box flexDirection="column">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const icon = step.status === "done" ? "✓" : step.status === "active" ? SPIN[tick % SPIN.length] : "○";
        const color = step.status === "done" ? T.good : step.status === "active" ? T.accentSoft : T.dim;
        return (
          <Text key={step.title}>
            <Text color={T.accent}>{last ? "╰─ " : "├─ "}</Text>
            <Text color={color}>{icon} </Text>
            <Text color={step.status === "todo" ? T.dim : T.bright}>{step.title}</Text>
          </Text>
        );
      })}
    </Box>
  );
}

function Table({ rows }: { rows: SessionRow[] }) {
  const width = Math.max(8, ...rows.map((r) => r.project.length + 1));
  return (
    <Box flexDirection="column">
      <Text color={T.dim}>{"Project".padEnd(width)} Tabs</Text>
      <Text color={T.border}>{"─".repeat(width + 5)}</Text>
      {rows.map((r) => (
        <Text key={r.project}>
          <Text color={T.text}>{r.project.padEnd(width)}</Text>
          <Text color={T.accentSoft}> {r.tabs}</Text>
        </Text>
      ))}
    </Box>
  );
}

function Approve({ onAnswer }: { onAnswer: (text: string) => void }) {
  const [choice, setChoice] = useState<boolean | null>(null);
  useInput((input) => {
    if (input.toLowerCase() === "y") {
      setChoice(true);
      onAnswer("Approved phase 2");
    }
    if (input.toLowerCase() === "n") {
      setChoice(false);
      onAnswer("Hold phase 2");
    }
  });
  const pill = (label: string, on: boolean) => (
    <Text backgroundColor={on ? T.accent : undefined} color={on ? T.bright : T.dim}> {label} </Text>
  );
  return (
    <Box gap={1}>
      <Text color={T.bright} bold>Ship phase 2?</Text>
      {pill("Y  Ship", choice === true)}
      {pill("N  Hold", choice === false)}
    </Box>
  );
}

function App() {
  const tick = useTick(110);
  const [progress, setProgress] = useState(0);
  const [rows, setRows] = useState<SessionRow[]>([]);
  const [answer, setAnswer] = useState("Press Y or N");
  useEffect(() => onEvery(3000, () => setProgress((p) => p + 1)), []);
  useEffect(() => onEvery(4000, () => void sessionRows().then(setRows, () => undefined)), []);
  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Text color={T.accentSoft} bold>B · own blocks on Ink</Text>
      <Callout title="Auth rollout">Steps advance every 3s (agent push). The table is live from rex.</Callout>
      <Box gap={2}>
        <Panel title="Plan"><Steps steps={stepsAt(progress)} tick={tick} /></Panel>
        <Panel title="Rex sessions"><Table rows={rows} /></Panel>
      </Box>
      <Approve onAnswer={(text) => setAnswer(`Sent to agent: ${text}`)} />
      <Text color={T.good}>● {answer}</Text>
    </Box>
  );
}

render(<App />);

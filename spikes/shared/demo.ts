import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

export type StepStatus = "done" | "active" | "todo";

export interface Step {
  title: string;
  status: StepStatus;
}

export interface SessionRow {
  project: string;
  tabs: string;
}

const STEP_TITLES = [
  "Read the current auth flow",
  "Add the OAuth provider",
  "Migrate existing sessions",
  "Remove the old login page",
  "Write the release note",
];

export function stepsAt(progress: number): Step[] {
  const active = progress % (STEP_TITLES.length + 1);
  return STEP_TITLES.map((title, index) => ({
    title,
    status: index < active ? "done" : index === active ? "active" : "todo",
  }));
}

export async function sessionRows(): Promise<SessionRow[]> {
  const { stdout } = await run("rex", ["ls", "--json"]);
  const { sessions } = JSON.parse(stdout) as { sessions: { session_id: string; label: string }[] };
  return Promise.all(
    sessions.map(async (session) => {
      const windows = await run("rex", ["window", "ls", "-s", session.session_id, "--json"]);
      const count = (JSON.parse(windows.stdout) as { windows: unknown[] }).windows.length;
      return { project: session.label, tabs: String(count) };
    }),
  );
}

export function onEvery(ms: number, task: () => void): () => void {
  task();
  const id = setInterval(task, ms);
  return () => clearInterval(id);
}

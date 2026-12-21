import { $ } from "bun";

type NodeStatus = "idle" | "working" | "waiting" | "done" | "failed";

interface TreeNode {
  label: string;
  status?: NodeStatus;
  detail?: string;
  children?: TreeNode[];
}

interface RexSession {
  session_id: string;
  label: string;
}

interface RexBlock {
  block_id: string;
  label: string;
}

interface RexWindow {
  window_id: string;
  label: string;
  layers: { blocks: RexBlock[] }[];
}

interface StatusRecord {
  state: string;
  app?: string;
  effective_app?: string;
  msg?: string;
  updated_at?: string;
}

interface Stat {
  label: string;
  value: number;
  tone?: "info" | "success" | "warning" | "danger";
}

const STATE_TO_STATUS: Record<string, NodeStatus> = {
  idle: "idle",
  working: "working",
  blocked: "waiting",
  done: "done",
  error: "failed",
};

const URGENCY: NodeStatus[] = ["waiting", "failed", "working", "done", "idle"];

class RexError extends Error {}

async function rexJson<T>(args: string[]): Promise<T | null> {
  const result = await $`rex ${args}`.quiet().nothrow();
  if (result.exitCode !== 0) return null;
  try {
    return JSON.parse(result.stdout.toString()) as T;
  } catch {
    return null;
  }
}

function mostUrgent(statuses: NodeStatus[]): NodeStatus {
  return URGENCY.find((status) => statuses.includes(status)) ?? "idle";
}

function latestRecord(records: StatusRecord[]): StatusRecord | undefined {
  return [...records].sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""))[0];
}

function node(
  label: string,
  status: NodeStatus,
  detail: string | undefined,
  children?: TreeNode[],
): TreeNode {
  return {
    label,
    status,
    ...(detail ? { detail } : {}),
    ...(children?.length ? { children } : {}),
  };
}

async function blockNode(sessionId: string, block: RexBlock): Promise<TreeNode> {
  const reply = await rexJson<{ records?: StatusRecord[] }>([
    "block",
    "call",
    "-s",
    sessionId,
    "-b",
    block.block_id,
    "program_status",
  ]);
  const record = latestRecord(reply?.records ?? []);
  const status = (record && STATE_TO_STATUS[record.state]) ?? "idle";
  const detail = record?.msg ?? record?.effective_app ?? record?.app;
  return node(block.label, status, detail);
}

async function windowNode(sessionId: string, window: RexWindow): Promise<TreeNode> {
  const blocks = window.layers.flatMap((layer) => layer.blocks);
  const children = await Promise.all(blocks.map((block) => blockNode(sessionId, block)));
  const [only] = children;
  if (children.length === 1 && only) return node(window.label, only.status ?? "idle", only.detail);
  return node(
    window.label,
    mostUrgent(children.flatMap((child) => (child.status ? [child.status] : []))),
    `${children.length} blocks`,
    children,
  );
}

async function sessionNode(session: RexSession): Promise<TreeNode> {
  const reply = await rexJson<{ windows?: RexWindow[] }>([
    "window",
    "ls",
    "-s",
    session.session_id,
    "--json",
  ]);
  const windows = reply?.windows ?? [];
  const children = await Promise.all(windows.map((window) => windowNode(session.session_id, window)));
  const plural = children.length === 1 ? "session" : "sessions";
  return node(
    session.label,
    mostUrgent(children.flatMap((child) => (child.status ? [child.status] : []))),
    `${children.length} ${plural}`,
    children,
  );
}

function countStatus(windows: TreeNode[], status: NodeStatus): number {
  return windows.filter((window) => window.status === status).length;
}

function summarize(projects: TreeNode[]): Stat[] {
  const windows = projects.flatMap((project) => project.children ?? []);
  return [
    { label: "Projects", value: projects.length },
    { label: "Sessions", value: windows.length },
    { label: "Working", value: countStatus(windows, "working"), tone: "info" },
    { label: "Waiting on you", value: countStatus(windows, "waiting"), tone: "warning" },
    { label: "Done", value: countStatus(windows, "done"), tone: "success" },
    { label: "Failed", value: countStatus(windows, "failed"), tone: "danger" },
  ];
}

async function main(): Promise<void> {
  const listing = await rexJson<{ sessions?: RexSession[] }>(["ls", "--json"]);
  if (!listing) throw new RexError("rex ls failed; is the Rex server running?");
  const projects = await Promise.all((listing.sessions ?? []).map(sessionNode));
  const tree = node(
    "Rex",
    mostUrgent(projects.flatMap((project) => (project.status ? [project.status] : []))),
    `${projects.length} projects`,
    projects,
  );
  process.stdout.write(`${JSON.stringify({ tree, stats: summarize(projects) })}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});

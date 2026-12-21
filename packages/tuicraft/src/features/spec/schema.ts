import { z } from "zod";

export const DURATION = /^(\d+)(ms|s|m|h)$/;
export const SOURCE_NAME = /^[a-zA-Z][\w-]*$/;

const duration = z.string().regex(DURATION, "use a duration like 500ms, 10s, 2m or 1h");
const parse = z.enum(["json", "text", "lines", "json-lines"]);

export const cmdSource = z.strictObject({
  cmd: z.string().min(1),
  every: duration.optional(),
  parse: parse.optional(),
  cwd: z.string().optional(),
  timeout: duration.optional(),
});

export const pushSource = z.strictObject({
  push: z.unknown(),
});

export const fileSource = z.strictObject({
  file: z.string().min(1),
  parse: parse.optional(),
});

export const httpSource = z.strictObject({
  http: z.url(),
  every: duration.optional(),
  parse: parse.optional(),
  headers: z.record(z.string(), z.string()).optional(),
  timeout: duration.optional(),
});

export const streamSource = z.strictObject({
  stream: z.string().min(1),
  parse: z.enum(["lines", "json-lines"]).optional(),
  keep: z.number().int().positive().max(10_000).optional(),
  cwd: z.string().optional(),
});

export const sourceSpec = z.union([cmdSource, pushSource, fileSource, httpSource, streamSource]);

export const sourceKinds = {
  cmd: cmdSource,
  push: pushSource,
  file: fileSource,
  http: httpSource,
  stream: streamSource,
} as const;

export type SourceKind = keyof typeof sourceKinds;
export const SOURCE_KINDS = Object.keys(sourceKinds) as SourceKind[];

const binding = {
  bind: z.string().min(1).optional(),
  path: z.string().optional(),
};

export const tone = z.enum(["neutral", "info", "success", "warning", "danger", "accent"]);
export const stepStatus = z.enum(["todo", "active", "done", "failed", "skipped"]);
export const nodeStatus = z.enum(["idle", "working", "waiting", "done", "failed"]);

const option = z.union([z.string(), z.strictObject({ label: z.string(), value: z.string() })]);

interface TreeNodeShape {
  label: string;
  status?: z.infer<typeof nodeStatus> | undefined;
  detail?: string | undefined;
  children?: TreeNodeShape[] | undefined;
}

export const treeNode: z.ZodType<TreeNodeShape> = z.lazy(() =>
  z.strictObject({
    label: z.string(),
    status: nodeStatus.optional(),
    detail: z.string().optional(),
    children: z.array(treeNode).optional(),
  }),
);

export const leafProps = {
  heading: z.strictObject({
    text: z.string(),
    level: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  }),
  text: z.strictObject({ text: z.string().optional(), ...binding }),
  callout: z.strictObject({ tone: tone.optional(), title: z.string().optional(), text: z.string() }),
  table: z.strictObject({
    columns: z.array(
      z.union([
        z.string(),
        z.strictObject({
          key: z.string(),
          label: z.string().optional(),
          align: z.enum(["left", "right"]).optional(),
        }),
      ]),
    ),
    rows: z.array(z.record(z.string(), z.unknown())).optional(),
    limit: z.number().int().positive().optional(),
    ...binding,
  }),
  stats: z.strictObject({
    items: z
      .array(
        z.strictObject({
          label: z.string(),
          value: z.union([z.string(), z.number()]),
          tone: tone.optional(),
          trend: z.enum(["up", "down", "flat"]).optional(),
        }),
      )
      .optional(),
    ...binding,
  }),
  code: z.strictObject({ code: z.string().optional(), language: z.string().optional(), ...binding }),
  diff: z.strictObject({ diff: z.string().optional(), ...binding }),
  steps: z.strictObject({
    items: z
      .array(z.strictObject({ title: z.string(), status: stepStatus, detail: z.string().optional() }))
      .optional(),
    ...binding,
  }),
  checklist: z.strictObject({
    items: z.array(z.strictObject({ label: z.string(), checked: z.boolean().optional() })).optional(),
    send: z.string().optional(),
    ...binding,
  }),
  progress: z.strictObject({
    value: z.number().min(0).max(1).optional(),
    label: z.string().optional(),
    ...binding,
  }),
  sparkline: z.strictObject({
    values: z.array(z.number()).optional(),
    label: z.string().optional(),
    ...binding,
  }),
  log: z.strictObject({ lines: z.number().int().positive().optional(), ...binding }),
  tree: z.strictObject({
    root: treeNode.optional(),
    layout: z.enum(["auto", "chart", "indent"]).optional(),
    ...binding,
  }),
  flow: z.strictObject({
    nodes: z.array(z.strictObject({ id: z.string(), label: z.string(), status: nodeStatus.optional() })),
    edges: z.array(z.strictObject({ from: z.string(), to: z.string(), label: z.string().optional() })),
  }),
  approve: z.strictObject({
    prompt: z.string(),
    send: z.string(),
    reject: z.string().optional(),
    approveLabel: z.string().optional(),
    rejectLabel: z.string().optional(),
  }),
  choose: z.strictObject({ prompt: z.string(), options: z.array(option).min(1), send: z.string() }),
  multiselect: z.strictObject({ prompt: z.string(), options: z.array(option).min(1), send: z.string() }),
  input: z.strictObject({ prompt: z.string(), placeholder: z.string().optional(), send: z.string() }),
  custom: z.strictObject({
    file: z.string().min(1),
    props: z.record(z.string(), z.unknown()).optional(),
    ...binding,
  }),
} as const;

export type LeafType = keyof typeof leafProps;
export const LEAF_TYPES = Object.keys(leafProps) as LeafType[];

export const CONTAINER_TYPES = ["columns", "rows", "card", "tabs"] as const;
export type ContainerType = (typeof CONTAINER_TYPES)[number];

export const TWO_WAY_TYPES = [
  "approve",
  "choose",
  "multiselect",
  "input",
  "checklist",
] as const satisfies readonly LeafType[];

export type LeafProps<T extends LeafType> = z.infer<(typeof leafProps)[T]>;

export type BlockNode =
  | { [T in LeafType]: { kind: "leaf"; type: T; props: LeafProps<T>; id: string } }[LeafType]
  | { kind: "columns"; type: "columns"; children: BlockNode[]; id: string }
  | { kind: "rows"; type: "rows"; children: BlockNode[]; id: string }
  | { kind: "card"; type: "card"; title?: string | undefined; children: BlockNode[]; id: string }
  | { kind: "tabs"; type: "tabs"; tabs: { title: string; children: BlockNode[] }[]; id: string };

export const appMeta = z.strictObject({
  title: z.string({ error: "an app needs a title, for example `title: Deploy watch`" }).min(1),
  description: z.string().optional(),
  theme: z.string().optional(),
  sources: z.record(z.string(), z.unknown()).optional(),
  layout: z
    .array(z.unknown(), { error: "an app needs a layout: a list of blocks" })
    .min(1, "an app needs at least one block in layout"),
});

export type SourceSpec = z.infer<typeof sourceSpec>;
export type CmdSourceSpec = z.infer<typeof cmdSource>;
export type FileSourceSpec = z.infer<typeof fileSource>;
export type HttpSourceSpec = z.infer<typeof httpSource>;
export type StreamSourceSpec = z.infer<typeof streamSource>;

export interface AppSpec {
  title: string;
  description?: string | undefined;
  theme?: string | undefined;
  sources: Record<string, SourceSpec>;
  layout: BlockNode[];
}

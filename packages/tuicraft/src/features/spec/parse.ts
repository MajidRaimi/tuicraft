import { parse as parseYaml } from "yaml";
import type { z } from "zod";
import {
  type AppSpec,
  appMeta,
  type BlockNode,
  CONTAINER_TYPES,
  type ContainerType,
  LEAF_TYPES,
  type LeafType,
  leafProps,
  SOURCE_KINDS,
  SOURCE_NAME,
  type SourceSpec,
  sourceKinds,
} from "./schema.ts";

export interface SpecIssue {
  path: string;
  message: string;
}

export type ParseResult = { ok: true; app: AppSpec } | { ok: false; issues: SpecIssue[] };

const KNOWN_TYPES = [...LEAF_TYPES, ...CONTAINER_TYPES].join(", ");

function zodIssues(error: z.ZodError, base: string): SpecIssue[] {
  return error.issues.map((issue) => ({
    path: [base, ...issue.path.map(String)].filter(Boolean).join("."),
    message: issue.message,
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLeafType(type: string): type is LeafType {
  return (LEAF_TYPES as string[]).includes(type);
}

function isContainerType(type: string): type is ContainerType {
  return (CONTAINER_TYPES as readonly string[]).includes(type);
}

function parseChildren(value: unknown, path: string, issues: SpecIssue[]): BlockNode[] {
  if (!Array.isArray(value)) {
    issues.push({ path, message: "expected a list of blocks" });
    return [];
  }
  return value.flatMap((entry, index) => {
    const node = parseBlock(entry, `${path}[${index}]`, issues);
    return node ? [node] : [];
  });
}

function parseContainer(
  type: ContainerType,
  body: unknown,
  path: string,
  issues: SpecIssue[],
): BlockNode | null {
  if (type === "columns") {
    return { kind: "columns", type, children: parseChildren(body, `${path}.columns`, issues), id: path };
  }
  if (type === "rows") {
    return { kind: "rows", type, children: parseChildren(body, `${path}.rows`, issues), id: path };
  }
  if (type === "card") {
    if (!isRecord(body)) {
      issues.push({ path: `${path}.card`, message: "card takes { title?, children: [blocks] }" });
      return null;
    }
    const title = typeof body.title === "string" ? body.title : undefined;
    return {
      kind: "card",
      type: "card",
      title,
      children: parseChildren(body.children, `${path}.card.children`, issues),
      id: path,
    };
  }
  if (!Array.isArray(body)) {
    issues.push({ path: `${path}.tabs`, message: "tabs takes a list of { title, children: [blocks] }" });
    return null;
  }
  const tabs = body.flatMap((tab, index) => {
    const tabPath = `${path}.tabs[${index}]`;
    if (!isRecord(tab) || typeof tab.title !== "string") {
      issues.push({ path: tabPath, message: "each tab needs a title and children" });
      return [];
    }
    return [{ title: tab.title, children: parseChildren(tab.children, `${tabPath}.children`, issues) }];
  });
  return { kind: "tabs", type: "tabs", tabs, id: path };
}

function parseBlock(entry: unknown, path: string, issues: SpecIssue[]): BlockNode | null {
  if (!isRecord(entry)) {
    issues.push({ path, message: `a block is an object with one key naming its type (${KNOWN_TYPES})` });
    return null;
  }
  const keys = Object.keys(entry);
  const type = keys[0];
  if (keys.length !== 1 || type === undefined) {
    issues.push({
      path,
      message: `a block has exactly one key, its type; found ${keys.length ? keys.join(", ") : "none"}`,
    });
    return null;
  }
  const body = entry[type];
  if (isContainerType(type)) return parseContainer(type, body, path, issues);
  if (!isLeafType(type)) {
    issues.push({ path, message: `unknown block "${type}"; use one of ${KNOWN_TYPES}` });
    return null;
  }
  const result = leafProps[type].safeParse(body ?? {});
  if (!result.success) {
    issues.push(...zodIssues(result.error, `${path}.${type}`));
    return null;
  }
  return { kind: "leaf", type, props: result.data, id: path } as BlockNode;
}

const KNOWN_SOURCE_KINDS = SOURCE_KINDS.join(", ");

function parseSource(name: string, body: unknown, issues: SpecIssue[]): SourceSpec | null {
  const path = `sources.${name}`;
  if (!SOURCE_NAME.test(name)) {
    issues.push({ path, message: "source names start with a letter and use letters, digits, - and _" });
    return null;
  }
  if (!isRecord(body)) {
    issues.push({ path, message: `a source is an object with one of ${KNOWN_SOURCE_KINDS}` });
    return null;
  }
  const kinds = SOURCE_KINDS.filter((kind) => kind in body);
  const kind = kinds[0];
  if (kinds.length !== 1 || kind === undefined) {
    issues.push({
      path,
      message: kinds.length
        ? `a source has exactly one of ${KNOWN_SOURCE_KINDS}; found ${kinds.join(" and ")}`
        : `a source needs one of ${KNOWN_SOURCE_KINDS}`,
    });
    return null;
  }
  const result = sourceKinds[kind].safeParse(body);
  if (!result.success) {
    issues.push(...zodIssues(result.error, path));
    return null;
  }
  return result.data;
}

function parseSources(input: Record<string, unknown>, issues: SpecIssue[]): Record<string, SourceSpec> {
  const sources: Record<string, SourceSpec> = {};
  for (const [name, body] of Object.entries(input)) {
    const source = parseSource(name, body, issues);
    if (source) sources[name] = source;
  }
  return sources;
}

function collectBindings(nodes: BlockNode[], into: Array<{ name: string; path: string }>) {
  for (const node of nodes) {
    if (node.kind === "leaf") {
      const bind = (node.props as { bind?: string }).bind;
      if (bind) into.push({ name: bind, path: `${node.id}.${node.type}.bind` });
    } else if (node.kind === "tabs") {
      for (const tab of node.tabs) collectBindings(tab.children, into);
    } else {
      collectBindings(node.children, into);
    }
  }
}

export function parseApp(input: unknown): ParseResult {
  const meta = appMeta.safeParse(input);
  if (!meta.success) return { ok: false, issues: zodIssues(meta.error, "") };
  const issues: SpecIssue[] = [];
  const sources = parseSources(meta.data.sources ?? {}, issues);
  const layout = parseChildren(meta.data.layout, "layout", issues);
  const declared = Object.keys(meta.data.sources ?? {});
  const bindings: Array<{ name: string; path: string }> = [];
  collectBindings(layout, bindings);
  for (const { name, path } of bindings) {
    if (!declared.includes(name)) {
      issues.push({
        path,
        message: `no source named "${name}"${declared.length ? `; sources are ${declared.join(", ")}` : ""}`,
      });
    }
  }
  if (issues.length) return { ok: false, issues };
  return {
    ok: true,
    app: {
      title: meta.data.title,
      description: meta.data.description,
      theme: meta.data.theme,
      sources,
      layout,
    },
  };
}

export function parseAppText(text: string): ParseResult {
  let data: unknown;
  try {
    data = parseYaml(text);
  } catch (error) {
    return {
      ok: false,
      issues: [{ path: "", message: `not valid YAML or JSON: ${(error as Error).message}` }],
    };
  }
  return parseApp(data);
}

export function formatIssues(issues: SpecIssue[]): string {
  return issues.map((issue) => `  ${issue.path || "(app)"}: ${issue.message}`).join("\n");
}

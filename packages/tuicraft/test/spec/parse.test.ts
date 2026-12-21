import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { starterApp } from "../../src/features/cli/starter.ts";
import { formatIssues, parseApp, parseAppText, type SpecIssue } from "../../src/features/spec/parse.ts";

const examplePlan = readFileSync(join(import.meta.dir, "..", "..", "examples", "plan.yaml"), "utf8");

function issuesOf(input: unknown): SpecIssue[] {
  const result = typeof input === "string" ? parseAppText(input) : parseApp(input);
  if (result.ok) throw new Error("expected the app to be invalid");
  return result.issues;
}

function minimal(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { title: "Demo", layout: [{ heading: { text: "Hi" } }], ...extra };
}

describe("valid apps", () => {
  test("parses the example plan with its sources and nested layout", () => {
    const result = parseAppText(examplePlan);
    if (!result.ok) throw new Error(formatIssues(result.issues));
    expect(result.app.title).toBe("Auth rollout");
    expect(Object.keys(result.app.sources)).toEqual(["steps", "clock"]);
    expect(result.app.layout.map((node) => node.type)).toEqual(["heading", "callout", "columns", "approve"]);
  });

  test("parses the starter that `tuicraft new` writes", () => {
    const result = parseAppText(starterApp("deploy-watch"));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.app.title).toBe("Deploy watch");
  });

  test("accepts JSON and every source kind", () => {
    const app = {
      title: "All sources",
      sources: {
        a: { cmd: "date", every: "2s", parse: "text" },
        b: { push: [] },
        c: { file: "./status.json", parse: "json" },
        d: { http: "https://example.com/health", every: "1m", timeout: "3s", headers: { Accept: "json" } },
        e: { stream: "tail -f log", keep: 20, parse: "json-lines" },
      },
      layout: [{ log: { bind: "e" } }, { text: { bind: "a" } }],
    };
    const result = parseAppText(JSON.stringify(app));
    expect(result.ok).toBe(true);
    if (result.ok) expect(Object.keys(result.app.sources)).toEqual(["a", "b", "c", "d", "e"]);
  });

  test("parses tabs and cards and gives every block a stable path id", () => {
    const result = parseApp(
      minimal({
        layout: [
          {
            tabs: [
              { title: "One", children: [{ card: { title: "C", children: [{ heading: { text: "x" } }] } }] },
            ],
          },
        ],
      }),
    );
    if (!result.ok) throw new Error(formatIssues(result.issues));
    const [tabs] = result.app.layout;
    expect(tabs?.kind).toBe("tabs");
    if (tabs?.kind === "tabs") expect(tabs.tabs[0]?.children[0]?.id).toBe("layout[0].tabs[0].children[0]");
  });
});

describe("agent-readable errors", () => {
  test("broken YAML", () => {
    expect(issuesOf("title: [unclosed")[0]?.message).toStartWith("not valid YAML or JSON");
  });

  test("an app that is not an object", () => {
    expect(issuesOf("just text").length).toBeGreaterThan(0);
  });

  test("missing title", () => {
    expect(issuesOf({ layout: [{ heading: { text: "x" } }] })).toContainEqual({
      path: "title",
      message: "an app needs a title, for example `title: Deploy watch`",
    });
  });

  test("missing or empty layout", () => {
    expect(issuesOf({ title: "x" })[0]).toEqual({
      path: "layout",
      message: "an app needs a layout: a list of blocks",
    });
    expect(issuesOf({ title: "x", layout: [] })[0]?.message).toBe(
      "an app needs at least one block in layout",
    );
  });

  test("unknown top-level keys", () => {
    expect(issuesOf(minimal({ colour: "red" }))[0]?.message).toContain("colour");
  });

  test("a block that is not an object", () => {
    expect(issuesOf(minimal({ layout: ["heading"] }))[0]).toEqual({
      path: "layout[0]",
      message: expect.stringContaining("a block is an object with one key naming its type"),
    });
  });

  test("a block with two type keys", () => {
    expect(
      issuesOf(minimal({ layout: [{ heading: { text: "a" }, callout: { text: "b" } }] }))[0]?.message,
    ).toBe("a block has exactly one key, its type; found heading, callout");
  });

  test("an unknown block type lists the known ones", () => {
    const [issue] = issuesOf(minimal({ layout: [{ chart: {} }] }));
    expect(issue?.path).toBe("layout[0]");
    expect(issue?.message).toContain('unknown block "chart"; use one of heading');
  });

  test("invalid block props point at the field", () => {
    const [issue] = issuesOf(minimal({ layout: [{ approve: { prompt: "Ship?" } }] }));
    expect(issue?.path).toBe("layout[0].approve.send");
  });

  test("malformed containers", () => {
    expect(issuesOf(minimal({ layout: [{ columns: "x" }] }))[0]?.path).toBe("layout[0].columns");
    expect(issuesOf(minimal({ layout: [{ card: "x" }] }))[0]?.message).toContain("card takes");
    expect(issuesOf(minimal({ layout: [{ tabs: {} }] }))[0]?.message).toContain("tabs takes");
    expect(issuesOf(minimal({ layout: [{ tabs: [{ children: [] }] }] }))[0]?.path).toBe("layout[0].tabs[0]");
  });

  test("a source that is not an object", () => {
    expect(issuesOf(minimal({ sources: { a: "date" } }))[0]).toEqual({
      path: "sources.a",
      message: "a source is an object with one of cmd, push, file, http, stream",
    });
  });

  test("a source without a kind", () => {
    expect(issuesOf(minimal({ sources: { a: { every: "1s" } } }))[0]?.message).toBe(
      "a source needs one of cmd, push, file, http, stream",
    );
  });

  test("a source with two kinds", () => {
    expect(issuesOf(minimal({ sources: { a: { cmd: "date", push: 1 } } }))[0]?.message).toContain(
      "found cmd and push",
    );
  });

  test("bad source fields name the source and field", () => {
    expect(issuesOf(minimal({ sources: { a: { cmd: "date", every: "10 seconds" } } }))[0]).toEqual({
      path: "sources.a.every",
      message: "use a duration like 500ms, 10s, 2m or 1h",
    });
    expect(issuesOf(minimal({ sources: { a: { http: "not a url" } } }))[0]?.path).toBe("sources.a.http");
    expect(issuesOf(minimal({ sources: { a: { stream: "x", keep: 0 } } }))[0]?.path).toBe("sources.a.keep");
  });

  test("bad source names", () => {
    expect(issuesOf(minimal({ sources: { "1bad": { push: 1 } } }))[0]?.message).toContain(
      "source names start with a letter and use letters, digits, - and _",
    );
  });

  test("binding to an unknown source lists the declared ones", () => {
    const app = minimal({ sources: { steps: { push: [] } }, layout: [{ steps: { bind: "stpes" } }] });
    expect(issuesOf(app)).toEqual([
      { path: "layout[0].steps.bind", message: 'no source named "stpes"; sources are steps' },
    ]);
  });

  test("binding when no sources are declared", () => {
    expect(issuesOf(minimal({ layout: [{ text: { bind: "clock" } }] }))[0]?.message).toBe(
      'no source named "clock"',
    );
  });

  test("reports problems from sources and layout together", () => {
    const app = minimal({ sources: { a: {} }, layout: [{ nope: {} }] });
    expect(issuesOf(app).map((issue) => issue.path)).toEqual(["sources.a", "layout[0]"]);
  });

  test("formats issues one per line with their path", () => {
    expect(
      formatIssues([
        { path: "", message: "a" },
        { path: "layout[0]", message: "b" },
      ]),
    ).toBe("  (app): a\n  layout[0]: b");
  });
});

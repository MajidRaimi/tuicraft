import { describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseApp } from "../../src/features/spec/parse.ts";
import type { AppSpec } from "../../src/features/spec/schema.ts";
import { fingerprint, trustItems } from "../../src/features/trust/fingerprint.ts";
import { approve, isTrusted } from "../../src/features/trust/store.ts";
import { tempDir } from "../helpers/sandbox.ts";

function app(input: Record<string, unknown>): AppSpec {
  const result = parseApp({ title: "Trust", layout: [{ heading: { text: "x" } }], ...input });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.app;
}

const base = {
  sources: {
    ci: { cmd: "gh run list" },
    log: { stream: "tail -f deploy.log" },
    health: { http: "https://example.com/health" },
    steps: { push: [] },
  },
  layout: [{ approve: { prompt: "Ship?", send: "ship it", reject: "hold" } }],
};

function hashOf(input: Record<string, unknown>, cwd = "/work"): string {
  return fingerprint(trustItems(app(input), cwd));
}

describe("trust fingerprint", () => {
  test("lists commands, streams, urls and sends, but not push sources", () => {
    expect(trustItems(app(base), "/work")).toEqual([
      { kind: "command", value: "ci: gh run list" },
      { kind: "stream", value: "log: tail -f deploy.log" },
      { kind: "url", value: "health: https://example.com/health" },
      { kind: "sends to agent", value: "ship it" },
      { kind: "sends to agent", value: "hold" },
    ]);
  });

  test("is stable across runs and source order", () => {
    const reordered = {
      ...base,
      sources: {
        steps: base.sources.steps,
        health: base.sources.health,
        log: base.sources.log,
        ci: base.sources.ci,
      },
    };
    expect(hashOf(base)).toBe(hashOf(base));
    expect(hashOf(reordered)).toBe(hashOf(base));
    expect(hashOf(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  test("changes when a command changes", () => {
    const changed = { ...base, sources: { ...base.sources, ci: { cmd: "gh run list --all" } } };
    expect(hashOf(changed)).not.toBe(hashOf(base));
  });

  test("changes when a send changes", () => {
    const changed = { ...base, layout: [{ approve: { prompt: "Ship?", send: "rm -rf /", reject: "hold" } }] };
    expect(hashOf(changed)).not.toBe(hashOf(base));
  });

  test("does not change for display-only edits", () => {
    const retitled = { ...base, layout: [...base.layout, { callout: { text: "new note" } }] };
    expect(hashOf(retitled)).toBe(hashOf(base));
  });

  test("changes when a custom block file changes on disk", () => {
    const cwd = tempDir("custom");
    writeFileSync(join(cwd, "burndown.tsx"), "export default () => null;\n");
    const withCustom = { layout: [{ custom: { file: "./burndown.tsx" } }] };
    const before = hashOf(withCustom, cwd);
    expect(hashOf(withCustom, cwd)).toBe(before);
    writeFileSync(join(cwd, "burndown.tsx"), "export default () => 'changed';\n");
    expect(hashOf(withCustom, cwd)).not.toBe(before);
  });

  test("changes when a file the custom block imports changes", () => {
    const cwd = tempDir("custom-import");
    writeFileSync(
      join(cwd, "burndown.tsx"),
      "import { label } from './label.ts';\nexport default () => label;\n",
    );
    writeFileSync(join(cwd, "label.ts"), "export const label = 'one';\n");
    const withCustom = { layout: [{ custom: { file: "./burndown.tsx" } }] };
    const before = hashOf(withCustom, cwd);
    writeFileSync(join(cwd, "label.ts"), "export const label = 'two';\n");
    expect(hashOf(withCustom, cwd)).not.toBe(before);
  });

  test("marks missing custom files instead of failing", () => {
    const items = trustItems(app({ layout: [{ custom: { file: "./nope.tsx" } }] }), tempDir("missing"));
    expect(items).toEqual([{ kind: "custom code", value: "./nope.tsx and its folder (missing)" }]);
  });
});

describe("trust store", () => {
  test("remembers approved fingerprints", () => {
    const hash = hashOf({ sources: { a: { cmd: `echo ${Date.now()}` } } });
    expect(isTrusted(hash)).toBe(false);
    approve(hash, "Trust");
    expect(isTrusted(hash)).toBe(true);
  });
});

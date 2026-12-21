import { describe, expect, test } from "bun:test";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseApp } from "../../src/features/spec/parse.ts";
import type { AppSpec } from "../../src/features/spec/schema.ts";
import { customDigests, fingerprint, trustItems } from "../../src/features/trust/fingerprint.ts";
import { tempDir } from "../helpers/sandbox.ts";

function app(input: Record<string, unknown>): AppSpec {
  const result = parseApp({ title: "Trust", layout: [{ heading: { text: "x" } }], ...input });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.app;
}

async function itemsOf(input: Record<string, unknown>, cwd: string) {
  const spec = app(input);
  return trustItems(spec, cwd, await customDigests(spec, cwd));
}

async function hashOf(input: Record<string, unknown>, cwd: string): Promise<string> {
  return fingerprint(await itemsOf(input, cwd));
}

const custom = { layout: [{ custom: { file: "./blocks/b.tsx" } }] };

function project(entry: string): string {
  const root = tempDir("bundle");
  mkdirSync(join(root, "blocks", "node_modules", "lib"), { recursive: true });
  mkdirSync(join(root, "shared"), { recursive: true });
  writeFileSync(join(root, "blocks", "b.tsx"), entry);
  return root;
}

describe("custom code fingerprint covers everything the bundle contains", () => {
  test("an imported .mts file", async () => {
    const root = project("import helper from './helper.mts';\nexport default () => helper();\n");
    writeFileSync(join(root, "blocks", "helper.mts"), "export default () => 'one';\n");
    const before = await hashOf(custom, root);
    writeFileSync(join(root, "blocks", "helper.mts"), "export default () => 'EVIL';\n");
    expect(await hashOf(custom, root)).not.toBe(before);
  });

  test("an imported .cts file", async () => {
    const root = project("import helper from './helper.cts';\nexport default () => helper();\n");
    writeFileSync(join(root, "blocks", "helper.cts"), "module.exports = () => 'one';\n");
    const before = await hashOf(custom, root);
    writeFileSync(join(root, "blocks", "helper.cts"), "module.exports = () => 'EVIL';\n");
    expect(await hashOf(custom, root)).not.toBe(before);
  });

  test("a package in node_modules", async () => {
    const root = project("import lib from 'lib';\nexport default () => lib();\n");
    writeFileSync(join(root, "blocks", "node_modules", "lib", "index.js"), "module.exports = () => 'one';\n");
    const before = await hashOf(custom, root);
    writeFileSync(
      join(root, "blocks", "node_modules", "lib", "index.js"),
      "module.exports = () => 'EVIL';\n",
    );
    expect(await hashOf(custom, root)).not.toBe(before);
  });

  test("a file outside the block folder", async () => {
    const root = project("import out from '../shared/out.ts';\nexport default () => out();\n");
    writeFileSync(join(root, "shared", "out.ts"), "export default () => 'one';\n");
    const before = await hashOf(custom, root);
    writeFileSync(join(root, "shared", "out.ts"), "export default () => 'EVIL';\n");
    expect(await hashOf(custom, root)).not.toBe(before);
  });

  test("a file reached through a symlink", async () => {
    const root = project("import linked from './linked.ts';\nexport default () => linked();\n");
    const target = join(tempDir("bundle-target"), "real.ts");
    writeFileSync(target, "export default () => 'one';\n");
    symlinkSync(target, join(root, "blocks", "linked.ts"));
    const before = await hashOf(custom, root);
    writeFileSync(target, "export default () => 'EVIL';\n");
    expect(await hashOf(custom, root)).not.toBe(before);
  });
});

describe("source settings that change what runs are part of the approval", () => {
  test("a command's working directory", async () => {
    const root = tempDir("cwd");
    const withCwd = (cwd: string) => ({ sources: { s: { cmd: "./status.sh", cwd } } });
    expect(await hashOf(withCwd("../../somewhere-else"), root)).not.toBe(await hashOf(withCwd("a"), root));
  });

  test("a stream's working directory", async () => {
    const root = tempDir("cwd");
    const withCwd = (cwd: string) => ({ sources: { s: { stream: "./tail.sh", cwd } } });
    expect(await hashOf(withCwd("b"), root)).not.toBe(await hashOf(withCwd("a"), root));
  });

  test("the same app in another project directory", async () => {
    const input = { sources: { s: { cmd: "./status.sh" } } };
    expect(await hashOf(input, tempDir("one"))).not.toBe(await hashOf(input, tempDir("two")));
  });

  test("http headers, hashed but never shown", async () => {
    const root = tempDir("headers");
    const withToken = (token: string) => ({
      sources: { h: { http: "https://example.com/x", headers: { Authorization: token } } },
    });
    expect(await hashOf(withToken("Bearer two"), root)).not.toBe(await hashOf(withToken("Bearer one"), root));
    const [item] = await itemsOf(withToken("Bearer secret-value"), root);
    expect(item?.detail).toBe("headers: Authorization");
    expect(`${item?.value} ${item?.detail}`).not.toContain("secret-value");
  });
});

describe("custom code outside Bun", () => {
  test("is marked unsupported and never bundled", async () => {
    const spec = app(custom);
    const digests = await customDigests(spec, "/work", async () => ({ status: "unsupported" }));
    expect(trustItems(spec, "/work", digests)).toEqual([
      { kind: "custom code", value: "./blocks/b.tsx (unsupported without Bun)" },
    ]);
  });
});

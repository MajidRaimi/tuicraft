import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { neutral } from "./presets/neutral.ts";
import type { ThemeDefinition } from "./types.ts";
import { loadUserThemes, readUserThemes } from "./user-themes.ts";

let root = "";
let env: NodeJS.ProcessEnv = {};
let cwd = "";

function theme(id: string, overrides: Partial<ThemeDefinition> = {}): ThemeDefinition {
  return { ...neutral, id, name: `Theme ${id}`, ...overrides };
}

function writeTheme(dir: string, file: string, content: unknown): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, file), typeof content === "string" ? content : JSON.stringify(content));
}

const globalDir = () => join(root, "config", "tuicraft", "themes");
const projectDir = () => join(cwd, ".tuicraft", "themes");

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "tuicraft-themes-"));
  env = { XDG_CONFIG_HOME: join(root, "config") };
  cwd = join(root, "project");
  mkdirSync(cwd, { recursive: true });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("readUserThemes", () => {
  test("returns nothing when no theme folders exist", () => {
    expect(readUserThemes(cwd, env)).toEqual({ themes: [], issues: [] });
  });

  test("reads valid themes from the global and project folders", () => {
    writeTheme(globalDir(), "ocean.json", theme("ocean"));
    writeTheme(projectDir(), "forest.json", theme("forest", { description: "Trees" }));
    const result = readUserThemes(cwd, env);
    expect(result.issues).toEqual([]);
    expect(result.themes.map((entry) => entry.id)).toEqual(["ocean", "forest"]);
  });

  test("ignores files that are not json", () => {
    writeTheme(projectDir(), "notes.txt", "hello");
    writeTheme(projectDir(), "ocean.json", theme("ocean"));
    expect(readUserThemes(cwd, env).themes.map((entry) => entry.id)).toEqual(["ocean"]);
  });

  test("fills a missing description with an empty string", () => {
    const { description: _, ...withoutDescription } = theme("plain");
    writeTheme(projectDir(), "plain.json", withoutDescription);
    expect(readUserThemes(cwd, env).themes[0]?.description).toBe("");
  });

  test("reports malformed json with the file path", () => {
    writeTheme(projectDir(), "broken.json", "{ not json");
    const result = readUserThemes(cwd, env);
    expect(result.themes).toEqual([]);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]?.file).toBe(join(projectDir(), "broken.json"));
  });

  test("reports each schema problem with its token path", () => {
    const invalid = theme("bad", {
      dark: { ...neutral.dark, accent: "blue" },
      light: { ...neutral.light, text: "#12" },
    });
    writeTheme(projectDir(), "bad.json", invalid);
    const messages = readUserThemes(cwd, env).issues.map((issue) => issue.message);
    expect(messages).toEqual([
      "light.text: expected a hex colour like #1a2b3c",
      "dark.accent: expected a hex colour like #1a2b3c",
    ]);
  });

  test("reports missing and misspelled tokens", () => {
    const { textMuted: _, ...rest } = neutral.dark;
    writeTheme(projectDir(), "typo.json", { ...theme("typo"), dark: { ...rest, textmuted: "#888888" } });
    const messages = readUserThemes(cwd, env).issues.map((issue) => issue.message);
    expect(messages.some((message) => message.startsWith("dark.textMuted:"))).toBe(true);
    expect(messages.some((message) => message.includes("textmuted"))).toBe(true);
  });

  test("rejects ids that are not lowercase slugs", () => {
    writeTheme(projectDir(), "upper.json", theme("My Theme"));
    expect(readUserThemes(cwd, env).issues[0]?.message).toBe("id: use lowercase letters, digits and dashes");
  });

  test("keeps loading good files next to bad ones", () => {
    writeTheme(projectDir(), "a-bad.json", "[]");
    writeTheme(projectDir(), "b-good.json", theme("good"));
    const result = readUserThemes(cwd, env);
    expect(result.themes.map((entry) => entry.id)).toEqual(["good"]);
    expect(result.issues).toHaveLength(1);
  });

  test("reports an unreadable folder instead of throwing", () => {
    if (process.getuid?.() === 0) return;
    mkdirSync(projectDir(), { recursive: true });
    chmodSync(projectDir(), 0o000);
    try {
      const result = readUserThemes(cwd, env);
      expect(result.issues[0]?.file).toBe(projectDir());
    } finally {
      chmodSync(projectDir(), 0o755);
    }
  });
});

interface Registrar {
  registered: Map<string, ThemeDefinition>;
  register: (theme: ThemeDefinition) => void;
}

describe("loadUserThemes", () => {
  function registrar(): Registrar {
    const registered = new Map<string, ThemeDefinition>();
    const register = (entry: ThemeDefinition): void => {
      registered.set(entry.id, entry);
    };
    return { registered, register };
  }

  test("registers every valid theme", () => {
    writeTheme(projectDir(), "sunset.json", theme("sunset", { name: "Sunset" }));
    writeTheme(projectDir(), "broken.json", "{");
    const { registered, register } = registrar();
    const result = loadUserThemes(cwd, env, register);
    expect(result.issues).toHaveLength(1);
    expect([...registered.keys()]).toEqual(["sunset"]);
    expect(registered.get("sunset")?.name).toBe("Sunset");
  });

  test("project themes override global themes with the same id", () => {
    writeTheme(globalDir(), "shared.json", theme("shared", { name: "Global" }));
    writeTheme(projectDir(), "shared.json", theme("shared", { name: "Project" }));
    const { registered, register } = registrar();
    loadUserThemes(cwd, env, register);
    expect(registered.get("shared")?.name).toBe("Project");
  });
});

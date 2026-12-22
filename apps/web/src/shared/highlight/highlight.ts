import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { createHighlighter, type Highlighter } from "shiki";
import { darkTheme, lightTheme } from "./themes";

const LANGUAGES = ["yaml", "json", "bash", "shell", "typescript", "tsx", "text", "diff", "toml"] as const;
const ALIASES: Record<string, string> = {
  sh: "bash",
  zsh: "bash",
  console: "bash",
  yml: "yaml",
  ts: "typescript",
};

let highlighter: Promise<Highlighter> | undefined;

function getHighlighter(): Promise<Highlighter> {
  highlighter ??= createHighlighter({ themes: [lightTheme, darkTheme], langs: [...LANGUAGES] });
  return highlighter;
}

function resolveLanguage(language: string | undefined): string {
  const name = ALIASES[language ?? ""] ?? language ?? "text";
  return (LANGUAGES as readonly string[]).includes(name) ? name : "text";
}

export async function highlight(code: string, language?: string): Promise<ReactNode> {
  const instance = await getHighlighter();
  const tree = instance.codeToHast(code, {
    lang: resolveLanguage(language),
    themes: { light: lightTheme.name ?? "tuicraft-light", dark: darkTheme.name ?? "tuicraft-dark" },
    defaultColor: false,
  });
  return toJsxRuntime(tree, { Fragment, jsx, jsxs });
}

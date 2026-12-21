import type { ThemeRegistration } from "shiki";

interface Palette {
  name: string;
  type: "light" | "dark";
  ink: string;
  soft: string;
  muted: string;
  spark: string;
}

function brandTheme({ name, type, ink, soft, muted, spark }: Palette): ThemeRegistration {
  return {
    name,
    type,
    colors: { "editor.foreground": ink, "editor.background": "#00000000" },
    tokenColors: [
      {
        scope: ["comment", "punctuation.definition.comment"],
        settings: { foreground: muted, fontStyle: "italic" },
      },
      {
        scope: [
          "entity.name.tag",
          "support.type.property-name",
          "meta.object-literal.key",
          "keyword",
          "storage",
        ],
        settings: { foreground: spark },
      },
      { scope: ["string", "string.unquoted"], settings: { foreground: soft } },
      {
        scope: ["constant.numeric", "constant.language", "constant.other", "variable.other.constant"],
        settings: { foreground: ink, fontStyle: "bold" },
      },
      {
        scope: [
          "punctuation",
          "meta.brace",
          "keyword.operator",
          "punctuation.separator",
          "punctuation.definition",
        ],
        settings: { foreground: muted },
      },
      {
        scope: ["entity.name.function", "support.function"],
        settings: { foreground: ink, fontStyle: "bold" },
      },
      { scope: ["markup.inserted"], settings: { foreground: spark } },
      { scope: ["markup.deleted"], settings: { foreground: muted } },
    ],
  };
}

export const lightTheme = brandTheme({
  name: "tuicraft-light",
  type: "light",
  ink: "#121316",
  soft: "#3d3c38",
  muted: "#6b6963",
  spark: "#8f5600",
});

export const darkTheme = brandTheme({
  name: "tuicraft-dark",
  type: "dark",
  ink: "#f4f3ef",
  soft: "#c9c7c0",
  muted: "#8f8d87",
  spark: "#ffb224",
});

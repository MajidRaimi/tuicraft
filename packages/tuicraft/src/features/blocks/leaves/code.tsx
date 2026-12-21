import { infoStringToFiletype, type StyleDefinitionInput, SyntaxStyle } from "@opentui/core";
import { useRenderer } from "@opentui/react";
import { useMemo } from "react";
import type { ThemeTokens } from "../../themes/types.ts";
import { placeholderText, textOf } from "../resolve.ts";
import type { LeafBlock } from "../types.ts";

export function syntaxStyles(tokens: ThemeTokens): Record<string, StyleDefinitionInput> {
  return {
    default: { fg: tokens.text },
    keyword: { fg: tokens.accent },
    "keyword.import": { fg: tokens.accent },
    string: { fg: tokens.success },
    "string.escape": { fg: tokens.warning },
    comment: { fg: tokens.textFaint, italic: true },
    number: { fg: tokens.warning },
    boolean: { fg: tokens.warning },
    constant: { fg: tokens.warning },
    function: { fg: tokens.textStrong },
    type: { fg: tokens.accentStrong },
    constructor: { fg: tokens.accentStrong },
    operator: { fg: tokens.textMuted },
    punctuation: { fg: tokens.textMuted },
    variable: { fg: tokens.text },
    property: { fg: tokens.text },
    attribute: { fg: tokens.warning },
    "markup.heading": { fg: tokens.textStrong, bold: true },
    "markup.strong": { fg: tokens.textStrong, bold: true },
    "markup.italic": { italic: true },
    "markup.raw": { fg: tokens.accentStrong },
    "markup.link": { fg: tokens.accent, underline: true },
    "markup.list": { fg: tokens.textFaint },
  };
}

type Renderer = ReturnType<typeof useRenderer>;

const stylesByRenderer = new WeakMap<Renderer, Map<string, SyntaxStyle>>();

export function syntaxStyleFor(renderer: Renderer, tokens: ThemeTokens): SyntaxStyle {
  const styles = stylesByRenderer.get(renderer) ?? new Map<string, SyntaxStyle>();
  stylesByRenderer.set(renderer, styles);
  const signature = Object.values(tokens).join(",");
  const cached = styles.get(signature);
  if (cached) return cached;
  const style = SyntaxStyle.fromStyles(syntaxStyles(tokens), renderer.nativeScene);
  styles.set(signature, style);
  return style;
}

export function useSyntaxStyle(tokens: ThemeTokens): SyntaxStyle {
  const renderer = useRenderer();
  return useMemo(() => syntaxStyleFor(renderer, tokens), [renderer, tokens]);
}

export function filetypeFor(language: string | undefined): { filetype?: string } {
  const filetype = language ? infoStringToFiletype(language) : undefined;
  return filetype ? { filetype } : {};
}

export const Code: LeafBlock<"code"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const style = useSyntaxStyle(tokens);
  const content = (props.code ?? textOf(data)).replace(/\n+$/, "");
  if (content.trim() === "") {
    return <text fg={tokens.textFaint}>{placeholderText(source, context.tick, "No code yet")}</text>;
  }
  return (
    <box flexDirection="column" backgroundColor={tokens.surface} paddingX={1}>
      {props.language ? <text fg={tokens.textFaint}>{props.language}</text> : null}
      <line-number fg={tokens.textFaint} minWidth={2} paddingRight={1}>
        <code
          content={content}
          syntaxStyle={style}
          fg={tokens.text}
          wrapMode="word"
          {...filetypeFor(props.language)}
        />
      </line-number>
    </box>
  );
};

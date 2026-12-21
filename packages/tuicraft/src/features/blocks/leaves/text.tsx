import type { ThemeTokens } from "../../themes/types.ts";
import { placeholderText, textOf } from "../resolve.ts";
import type { LeafBlock } from "../types.ts";

export type InlineStyle = "plain" | "bold" | "italic" | "code" | "link";

export interface InlineToken {
  offset: number;
  style: InlineStyle;
  text: string;
}

export type MarkdownLine =
  | { id: number; kind: "heading"; level: 1 | 2 | 3; tokens: InlineToken[] }
  | { id: number; kind: "bullet"; marker: string; depth: number; tokens: InlineToken[] }
  | { id: number; kind: "paragraph"; tokens: InlineToken[] }
  | { id: number; kind: "blank" };

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]*\)|\*[^*\s][^*]*\*)/g;
const HEADING = /^(#{1,3})\s+(.*)$/;
const BULLET = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const INDENT = 2;

function inlineToken(raw: string, offset: number): InlineToken {
  if (raw.startsWith("**")) return { offset, style: "bold", text: raw.slice(2, -2) };
  if (raw.startsWith("`")) return { offset, style: "code", text: raw.slice(1, -1) };
  if (raw.startsWith("[")) return { offset, style: "link", text: raw.slice(1, raw.indexOf("](")) };
  return { offset, style: "italic", text: raw.slice(1, -1) };
}

export function parseInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let cursor = 0;
  for (const match of line.matchAll(INLINE)) {
    if (match.index > cursor)
      tokens.push({ offset: cursor, style: "plain", text: line.slice(cursor, match.index) });
    tokens.push(inlineToken(match[0], match.index));
    cursor = match.index + match[0].length;
  }
  if (cursor < line.length) tokens.push({ offset: cursor, style: "plain", text: line.slice(cursor) });
  return tokens;
}

function parseLine(line: string, id: number): MarkdownLine {
  if (line.trim() === "") return { id, kind: "blank" };
  const heading = HEADING.exec(line);
  if (heading) {
    const level = Math.min(3, heading[1]?.length ?? 1) as 1 | 2 | 3;
    return { id, kind: "heading", level, tokens: parseInline(heading[2] ?? "") };
  }
  const bullet = BULLET.exec(line);
  if (bullet) {
    const marker = /\d/.test(bullet[2] ?? "") ? (bullet[2] ?? "") : "•";
    const depth = Math.floor((bullet[1]?.length ?? 0) / INDENT);
    return { id, kind: "bullet", marker, depth, tokens: parseInline(bullet[3] ?? "") };
  }
  return { id, kind: "paragraph", tokens: parseInline(line.trim()) };
}

function spaceHeadings(lines: MarkdownLine[]): MarkdownLine[] {
  return lines.flatMap((line, index) =>
    line.kind === "heading" && index > 0 ? [{ id: -line.id, kind: "blank" as const }, line] : [line],
  );
}

function collapseBlanks(lines: MarkdownLine[]): MarkdownLine[] {
  return lines
    .filter((line, index) => line.kind !== "blank" || (index > 0 && lines[index - 1]?.kind !== "blank"))
    .filter((line, index, kept) => line.kind !== "blank" || index < kept.length - 1);
}

export function parseMarkdown(source: string): MarkdownLine[] {
  return collapseBlanks(spaceHeadings(source.replace(/\t/g, "  ").split(/\r?\n/).map(parseLine)));
}

function Inline({ token, tokens }: { token: InlineToken; tokens: ThemeTokens }) {
  if (token.style === "bold") {
    return (
      <span fg={tokens.textStrong}>
        <strong>{token.text}</strong>
      </span>
    );
  }
  if (token.style === "italic") return <em>{token.text}</em>;
  if (token.style === "code") {
    return (
      <span fg={tokens.accentStrong} bg={tokens.raised}>
        {token.text}
      </span>
    );
  }
  if (token.style === "link") {
    return (
      <span fg={tokens.accent}>
        <u>{token.text}</u>
      </span>
    );
  }
  return <>{token.text}</>;
}

function InlineText({ parts, color, tokens }: { parts: InlineToken[]; color: string; tokens: ThemeTokens }) {
  return (
    <text fg={color} wrapMode="word">
      {parts.map((token) => (
        <Inline key={token.offset} token={token} tokens={tokens} />
      ))}
    </text>
  );
}

function headingColor(level: 1 | 2 | 3, tokens: ThemeTokens): string {
  if (level === 1) return tokens.textStrong;
  return level === 2 ? tokens.text : tokens.textMuted;
}

function MarkdownRow({ line, tokens }: { line: MarkdownLine; tokens: ThemeTokens }) {
  if (line.kind === "blank") return <box height={1} />;
  if (line.kind === "paragraph")
    return <InlineText parts={line.tokens} color={tokens.text} tokens={tokens} />;
  if (line.kind === "heading") {
    return (
      <text fg={headingColor(line.level, tokens)} wrapMode="word">
        <strong>
          {line.tokens.map((token) => (
            <Inline key={token.offset} token={token} tokens={tokens} />
          ))}
        </strong>
      </text>
    );
  }
  return (
    <box flexDirection="row" paddingLeft={line.depth * INDENT}>
      <text fg={tokens.textFaint}>{`${line.marker} `}</text>
      <box flexGrow={1} flexShrink={1}>
        <InlineText parts={line.tokens} color={tokens.text} tokens={tokens} />
      </box>
    </box>
  );
}

export const Text: LeafBlock<"text"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const content = props.text ?? textOf(data);
  if (content.trim() === "") {
    return <text fg={tokens.textFaint}>{placeholderText(source, context.tick, "Nothing to show yet")}</text>;
  }
  return (
    <box flexDirection="column">
      {parseMarkdown(content).map((line) => (
        <MarkdownRow key={line.id} line={line} tokens={tokens} />
      ))}
    </box>
  );
};

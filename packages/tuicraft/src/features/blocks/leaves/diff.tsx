import { pathToFiletype, type SyntaxStyle } from "@opentui/core";
import type { ThemeTokens } from "../../themes/types.ts";
import { placeholderText, textOf, truncate } from "../resolve.ts";
import type { LeafBlock } from "../types.ts";
import { useSyntaxStyle } from "./code.tsx";

export interface FilePatch {
  key: string;
  name: string;
  patch: string;
  added: number;
  removed: number;
  hasHunks: boolean;
}

const TINT = 0.16;
const FILE_START = /^diff --git /;
const HUNK = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/;
const HUNK_LINE = /^[ +\-\\]/;

function opensFile(line: string, next: string | undefined, current: string[]): boolean {
  if (FILE_START.test(line)) return true;
  const isHeader = line.startsWith("--- ") && (next ?? "").startsWith("+++ ");
  return isHeader && current.some((entry) => entry.startsWith("@@"));
}

function chunkFiles(lines: string[]): string[][] {
  const files: string[][] = [];
  lines.forEach((line, index) => {
    const current = files.at(-1);
    if (!current || opensFile(line, lines[index + 1], current)) files.push([line]);
    else current.push(line);
  });
  return files;
}

function fileName(lines: string[]): string {
  const target = lines
    .find((line) => line.startsWith("+++ "))
    ?.slice(4)
    .trim();
  const origin = lines
    .find((line) => line.startsWith("--- "))
    ?.slice(4)
    .trim();
  const header = lines.find((line) => FILE_START.test(line))?.split(" b/")[1];
  const name = target && target !== "/dev/null" ? target : (origin ?? header ?? "");
  return name.replace(/^[ab]\//, "").replace(/\t.*$/, "");
}

function countLines(lines: string[], sign: "+" | "-"): number {
  const header = `${sign}${sign}${sign} `;
  return lines.filter((line) => line.startsWith(sign) && !line.startsWith(header)).length;
}

function segmentHunks(lines: string[]): string[][] {
  const segments: string[][] = [[]];
  for (const line of lines) {
    if (HUNK.test(line)) segments.push([line]);
    else segments.at(-1)?.push(line);
  }
  return segments;
}

function rewriteHunk([header = "", ...body]: string[]): string[] {
  const match = HUNK.exec(header);
  if (!match) return [header, ...body];
  const lines = body.map((line) => (HUNK_LINE.test(line) ? line : ` ${line}`));
  const before = lines.filter((line) => line.startsWith(" ") || line.startsWith("-")).length;
  const after = lines.filter((line) => line.startsWith(" ") || line.startsWith("+")).length;
  return [`@@ -${match[1]},${before} +${match[2]},${after} @@${match[3] ?? ""}`, ...lines];
}

export function normalizeHunks(lines: string[]): string[] {
  const [preamble = [], ...hunks] = segmentHunks(lines);
  return [...preamble, ...hunks.flatMap(rewriteHunk)];
}

export function splitPatch(diff: string): FilePatch[] {
  const lines = diff.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n");
  return chunkFiles(lines)
    .filter((file) => file.some((line) => line.trim() !== ""))
    .map(normalizeHunks)
    .map((file, index) => ({
      key: `${index}:${fileName(file)}`,
      name: fileName(file),
      patch: `${file.join("\n")}\n`,
      added: countLines(file, "+"),
      removed: countLines(file, "-"),
      hasHunks: file.some((line) => HUNK.test(line)),
    }));
}

function channels(hex: string): number[] | undefined {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const digits = match?.[1];
  if (!digits) return undefined;
  return [0, 2, 4].map((start) => Number.parseInt(digits.slice(start, start + 2), 16));
}

export function blend(color: string, base: string, amount: number): string {
  const top = channels(color);
  const bottom = channels(base);
  if (!top || !bottom) return base;
  const mixed = top.map((channel, index) =>
    Math.round(channel * amount + (bottom[index] ?? 0) * (1 - amount)),
  );
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

export function diffTints(tokens: ThemeTokens): { added: string; removed: string } {
  return {
    added: blend(tokens.success, tokens.background, TINT),
    removed: blend(tokens.danger, tokens.background, TINT),
  };
}

function lineColor(line: string, tokens: ThemeTokens): string {
  if (line.startsWith("+++") || line.startsWith("---")) return tokens.textMuted;
  if (line.startsWith("+")) return tokens.success;
  if (line.startsWith("-")) return tokens.danger;
  if (line.startsWith("@@")) return tokens.accent;
  return tokens.text;
}

function PlainPatch({ patch, width, tokens }: { patch: string; width: number; tokens: ThemeTokens }) {
  const lines = patch
    .replace(/\n$/, "")
    .split("\n")
    .map((text, index) => ({ key: `${index}:${text}`, text }));
  return (
    <box flexDirection="column">
      {lines.map((line) => (
        <text key={line.key} fg={lineColor(line.text, tokens)}>
          {truncate(line.text, width)}
        </text>
      ))}
    </box>
  );
}

function FileHeader({ file, width, tokens }: { file: FilePatch; width: number; tokens: ThemeTokens }) {
  const added = ` +${file.added}`;
  const removed = ` -${file.removed}`;
  return (
    <text>
      <span fg={tokens.textStrong}>
        <strong>{truncate(file.name, Math.max(1, width - added.length - removed.length))}</strong>
      </span>
      <span fg={tokens.success}>{added}</span>
      <span fg={tokens.danger}>{removed}</span>
    </text>
  );
}

interface FileDiffProps {
  file: FilePatch;
  width: number;
  tokens: ThemeTokens;
  style: SyntaxStyle;
}

function FileDiff({ file, width, tokens, style }: FileDiffProps) {
  const tints = diffTints(tokens);
  const filetype = pathToFiletype(file.name);
  return (
    <diff
      diff={file.patch}
      view="unified"
      syntaxStyle={style}
      fg={tokens.text}
      wrapMode="word"
      lineNumberFg={tokens.textFaint}
      addedBg={tints.added}
      removedBg={tints.removed}
      addedLineNumberBg={tints.added}
      removedLineNumberBg={tints.removed}
      addedSignColor={tokens.success}
      removedSignColor={tokens.danger}
      width={width}
      {...(filetype ? { filetype } : {})}
    />
  );
}

export const Diff: LeafBlock<"diff"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const style = useSyntaxStyle(tokens);
  const files = splitPatch(props.diff ?? textOf(data));
  if (files.length === 0) {
    return <text fg={tokens.textFaint}>{placeholderText(source, context.tick, "No changes")}</text>;
  }
  return (
    <box flexDirection="column" gap={1}>
      {files.map((file) => (
        <box key={file.key} flexDirection="column">
          {file.name ? <FileHeader file={file} width={context.width} tokens={tokens} /> : null}
          {file.hasHunks ? (
            <FileDiff file={file} width={context.width} tokens={tokens} style={style} />
          ) : (
            <PlainPatch patch={file.patch} width={context.width} tokens={tokens} />
          )}
        </box>
      ))}
    </box>
  );
};

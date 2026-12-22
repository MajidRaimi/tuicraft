import type { FaqEntry } from "@/shared/seo/schema";
import { markdownLines, plainInline } from "./outline/outline";

const QUESTION = /^##\s+(.+?)\s*#*\s*$/;

interface DraftEntry {
  question: string;
  lines: string[];
}

function plainAnswer(lines: readonly string[]): string {
  return plainInline(lines.join(" ")).replace(/\s+/g, " ").trim();
}

export function faqEntriesOf(markdown: string): FaqEntry[] {
  const drafts: DraftEntry[] = [];
  for (const { text, inCode } of markdownLines(markdown)) {
    const question = inCode ? null : QUESTION.exec(text);
    if (question?.[1]) drafts.push({ question: plainInline(question[1]), lines: [] });
    else if (!inCode) drafts.at(-1)?.lines.push(text);
  }
  return drafts
    .map((draft) => ({ question: draft.question, answer: plainAnswer(draft.lines) }))
    .filter((entry) => entry.answer.length > 0);
}

import type { FaqEntry } from "@/shared/seo/schema";
import { plainHeading } from "./outline/outline";

const FENCE = /^\s*(```|~~~)/;
const QUESTION = /^##\s+(.+?)\s*#*\s*$/;

interface DraftEntry {
  question: string;
  lines: string[];
}

function plainAnswer(lines: readonly string[]): string {
  return plainHeading(lines.join(" ")).replace(/\s+/g, " ").trim();
}

export function faqEntriesOf(markdown: string): FaqEntry[] {
  const drafts: DraftEntry[] = [];
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (FENCE.test(line)) fenced = !fenced;
    const question = fenced ? null : QUESTION.exec(line);
    if (question?.[1]) drafts.push({ question: plainHeading(question[1]), lines: [] });
    else drafts.at(-1)?.lines.push(line);
  }
  return drafts
    .map((draft) => ({ question: draft.question, answer: plainAnswer(draft.lines) }))
    .filter((entry) => entry.answer.length > 0);
}

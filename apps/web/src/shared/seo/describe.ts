const SENTENCE = /\S.*?[.!?]+(?=\s|$)/g;
const DESCRIPTION_LIMIT = 200;

export function clampToSentences(text: string, limit = DESCRIPTION_LIMIT): string {
  if (text.length <= limit) return text;
  const kept: string[] = [];
  for (const sentence of text.match(SENTENCE) ?? []) {
    if ([...kept, sentence].join(" ").length > limit) break;
    kept.push(sentence);
  }
  return kept.length > 0 ? kept.join(" ") : text;
}

export function codeFence(source: string): string {
  const longestRun = Math.max(0, ...(source.match(/`+/g) ?? []).map((run) => run.length));
  return "`".repeat(Math.max(3, longestRun + 1));
}

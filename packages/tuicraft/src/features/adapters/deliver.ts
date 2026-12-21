export function singleLine(text: string): string {
  return text.replace(/\s*\n\s*/g, " ").trim();
}

export function landed(screen: string, text: string): boolean {
  const probe = singleLine(text).slice(0, 24);
  return probe.length > 0 && screen.replace(/\s+/g, " ").includes(probe.replace(/\s+/g, " "));
}

export const settle = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

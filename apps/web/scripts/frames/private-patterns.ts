const PRIVATE_PATTERNS_ENV = "TUICRAFT_PRIVATE_PATTERNS";

export function localPrivatePatterns(): RegExp[] {
  const source = process.env[PRIVATE_PATTERNS_ENV] ?? "";
  return source
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => new RegExp(entry, "i"));
}

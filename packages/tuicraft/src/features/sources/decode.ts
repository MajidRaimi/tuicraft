export type ParseMode = "json" | "text" | "lines" | "json-lines";

export function decode(raw: string, mode: ParseMode | undefined): unknown {
  const text = raw.replace(/\s+$/, "");
  switch (mode ?? "auto") {
    case "text":
      return text;
    case "lines":
      return text ? text.split("\n") : [];
    case "json-lines":
      return text
        ? text
            .split("\n")
            .filter(Boolean)
            .map((line) => JSON.parse(line))
        : [];
    case "json":
      return JSON.parse(text);
    default:
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
  }
}

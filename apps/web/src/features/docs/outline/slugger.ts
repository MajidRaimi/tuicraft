const DROPPED = /[^\p{L}\p{M}\p{N}\p{Pc} -]/gu;

export type Slugger = (text: string) => string;

export function createSlugger(): Slugger {
  const seen = new Map<string, number>();
  return (text) => {
    const base = text.toLowerCase().replace(DROPPED, "").replace(/ /g, "-");
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

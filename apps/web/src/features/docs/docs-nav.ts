import { type Doc, listDocs } from "./docs";

export interface DocGroup {
  title: string;
  docs: Doc[];
}

const GROUPS: readonly { title: string; slugs: readonly string[] }[] = [
  { title: "Start", slugs: ["getting-started", "agents", "how-it-works", "use-cases"] },
  { title: "Write apps", slugs: ["spec-reference", "blocks", "sources", "two-way", "themes"] },
  { title: "Run them", slugs: ["terminals", "trust-and-security", "cli", "faq"] },
];

export function docGroups(): DocGroup[] {
  const docs = listDocs();
  const placed = new Set(GROUPS.flatMap((group) => group.slugs));
  const grouped = GROUPS.map((group) => ({
    title: group.title,
    docs: group.slugs.flatMap((slug) => docs.filter((doc) => doc.slug === slug)),
  }));
  const rest = docs.filter((doc) => !placed.has(doc.slug));
  return [...grouped, { title: "More", docs: rest }].filter((group) => group.docs.length > 0);
}

export interface DocNeighbours {
  previous?: Doc | undefined;
  next?: Doc | undefined;
}

export function neighbours(slug: string): DocNeighbours {
  const ordered = docGroups().flatMap((group) => group.docs);
  const index = ordered.findIndex((doc) => doc.slug === slug);
  if (index < 0) return {};
  return { previous: ordered[index - 1], next: ordered[index + 1] };
}

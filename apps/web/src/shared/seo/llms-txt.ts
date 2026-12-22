export interface LlmsLink {
  title: string;
  url: string;
  description: string;
}

export interface LlmsSection {
  title: string;
  links: readonly LlmsLink[];
}

export interface LlmsIndex {
  title: string;
  summary: string;
  details: readonly string[];
  sections: readonly LlmsSection[];
}

function linkLine({ title, url, description }: LlmsLink): string {
  return description ? `- [${title}](${url}): ${description}` : `- [${title}](${url})`;
}

function sectionBlock({ title, links }: LlmsSection): string {
  return [`## ${title}`, links.map(linkLine).join("\n")].join("\n\n");
}

export function formatLlmsTxt({ title, summary, details, sections }: LlmsIndex): string {
  return [
    `# ${title}`,
    `> ${summary}`,
    details.map((detail) => `- ${detail}`).join("\n"),
    ...sections.map(sectionBlock),
  ].join("\n\n");
}

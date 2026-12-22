import { docMarkdownPath } from "@/features/docs/doc-paths";
import { docGroups } from "@/features/docs/docs-nav";
import {
  exampleLabelOf,
  exampleMarkdownPath,
  exampleSearchDescription,
} from "@/features/examples/example-meta";
import { orderedExamples } from "@/features/examples/example-order";
import { listExamples } from "@/shared/content/examples";
import { formatLlmsTxt, type LlmsLink } from "@/shared/seo/llms-txt";
import { absoluteUrl } from "@/shared/seo/schema";
import { textResponse } from "@/shared/seo/text-response";
import {
  CLI_INSTALL_COMMAND,
  NPM_URL,
  PLUGIN_COMMANDS,
  REPO_URL,
  SITE_NAME,
  SITE_SUMMARY,
  SKILL_COMMAND,
  SKILLS_PAGE_URL,
} from "@/shared/site";

export const dynamic = "force-static";

const DETAILS = [
  `Install the CLI with \`${CLI_INSTALL_COMMAND}\`, or run it without installing as \`bunx tuicraft\`. It needs Bun 1.3 or newer on macOS or Linux.`,
  `Install the agent skill with \`${SKILL_COMMAND}\`. In Claude Code you can install it as a plugin instead: ${PLUGIN_COMMANDS.map((command) => `\`${command}\``).join(", then ")}.`,
  "Terminals: Rex and tmux work today. WezTerm, Kitty and Zellij are in beta.",
  "Agents: Claude Code, OpenCode and Pi are tested end to end. Other agents the skills CLI supports should work but are not yet tested.",
  "tuicraft is MIT licensed and makes no network calls of its own.",
];

const OPTIONAL_LINKS: readonly LlmsLink[] = [
  {
    title: "Full documentation",
    url: absoluteUrl("/llms-full.txt"),
    description: "every docs page in one markdown file",
  },
  { title: "Source code", url: REPO_URL, description: "the GitHub repository, issues and releases" },
  { title: "npm package", url: NPM_URL, description: "the tuicraft CLI on npm" },
  { title: "Agent skill", url: SKILLS_PAGE_URL, description: "the tuicraft skill on skills.sh" },
];

function docLinks(): LlmsLink[] {
  return docGroups().flatMap((group) =>
    group.docs.map((doc) => ({
      title: doc.title,
      url: absoluteUrl(docMarkdownPath(doc.slug)),
      description: doc.description,
    })),
  );
}

function exampleLinks(): LlmsLink[] {
  return orderedExamples(listExamples()).map((example) => ({
    title: exampleLabelOf(example),
    url: absoluteUrl(exampleMarkdownPath(example.name)),
    description: exampleSearchDescription(example),
  }));
}

export function GET(): Response {
  const body = formatLlmsTxt({
    title: SITE_NAME,
    summary: SITE_SUMMARY,
    details: DETAILS,
    sections: [
      { title: "Docs", links: docLinks() },
      { title: "Examples", links: exampleLinks() },
      { title: "Optional", links: OPTIONAL_LINKS },
    ],
  });
  return textResponse(body, "text/plain");
}

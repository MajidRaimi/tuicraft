import { docMarkdown } from "@/features/docs/doc-markdown";
import { DOCS_PATH } from "@/features/docs/doc-paths";
import { docGroups } from "@/features/docs/docs-nav";
import { absoluteUrl } from "@/shared/seo/schema";
import { textResponse } from "@/shared/seo/text-response";
import { REPO_URL, SITE_NAME, SITE_SUMMARY } from "@/shared/site";

export const dynamic = "force-static";

const SEPARATOR = "\n\n---\n\n";

export function GET(): Response {
  const intro = [
    `# ${SITE_NAME} documentation`,
    `> ${SITE_SUMMARY}`,
    `Every page of the docs at ${absoluteUrl(DOCS_PATH)}, as markdown, in reading order. The source lives in the docs folder of ${REPO_URL}.`,
  ].join("\n\n");
  const docs = docGroups().flatMap((group) => group.docs.map(docMarkdown));
  return textResponse([intro, ...docs].join(SEPARATOR), "text/plain");
}

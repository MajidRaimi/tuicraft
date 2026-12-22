import { docsBundleMarkdown } from "@/features/docs/doc-markdown";
import { textResponse } from "@/shared/seo/text-response";

export const dynamic = "force-static";

export function GET(): Response {
  return textResponse(docsBundleMarkdown(), "text/plain");
}

import { docLlmsLinks } from "@/features/docs/doc-markdown";
import { exampleLlmsLinks } from "@/features/examples/example-markdown";
import { formatLlmsTxt } from "@/shared/seo/llms-txt";
import { SITE_LLMS_INTRO, SITE_LLMS_OPTIONAL } from "@/shared/seo/site-llms";
import { textResponse } from "@/shared/seo/text-response";

export const dynamic = "force-static";

export function GET(): Response {
  const body = formatLlmsTxt({
    ...SITE_LLMS_INTRO,
    sections: [
      { title: "Docs", links: docLlmsLinks() },
      { title: "Examples", links: exampleLlmsLinks() },
      SITE_LLMS_OPTIONAL,
    ],
  });
  return textResponse(body, "text/plain");
}

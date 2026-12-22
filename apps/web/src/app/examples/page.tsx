import type { Metadata } from "next";
import { EXAMPLES_PATH } from "@/features/examples/example-meta";
import { orderedExamples } from "@/features/examples/example-order";
import { examplesIndexStructuredData } from "@/features/examples/example-schema";
import { ExamplesIndexPage } from "@/features/examples/examples-index-page";
import { listExamples } from "@/shared/content/examples";
import { JsonLd } from "@/shared/seo/json-ld";
import { pageMetadata } from "@/shared/seo/page-metadata";

const TITLE = "Examples";
const DESCRIPTION =
  "Ready-made tuicraft apps for the pane beside your coding agent: live plan, PR review, deploy watch, git dashboard, test watcher, incident board and more.";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: EXAMPLES_PATH,
});

export default function Page() {
  const examples = orderedExamples(listExamples());
  return (
    <>
      <JsonLd data={examplesIndexStructuredData({ title: TITLE, description: DESCRIPTION, examples })} />
      <ExamplesIndexPage />
    </>
  );
}

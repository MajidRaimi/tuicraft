import type { Metadata } from "next";
import { DOCS_PATH } from "@/features/docs/doc-paths";
import { docsIndexStructuredData } from "@/features/docs/doc-schema";
import { DocsIndexPage } from "@/features/docs/docs-index-page";
import { docGroups } from "@/features/docs/docs-nav";
import { JsonLd } from "@/shared/seo/json-ld";
import { pageMetadata } from "@/shared/seo/page-metadata";

const TITLE = "Documentation";
const DESCRIPTION =
  "The tuicraft docs: install the CLI and agent skill, write a terminal app in YAML, feed it live data and send answers back to your coding agent.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: DOCS_PATH });

export default function Page() {
  return (
    <>
      <JsonLd
        data={docsIndexStructuredData({ title: TITLE, description: DESCRIPTION, groups: docGroups() })}
      />
      <DocsIndexPage />
    </>
  );
}

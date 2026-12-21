import type { Metadata } from "next";
import { DocsIndexPage } from "@/features/docs/docs-index-page";
import { pageMetadata } from "@/shared/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Documentation",
  description: "Install tuicraft, write an app, feed it live data and send answers back to your agent.",
  path: "/docs/",
});

export default function Page() {
  return <DocsIndexPage />;
}

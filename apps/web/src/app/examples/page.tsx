import type { Metadata } from "next";
import { ExamplesIndexPage } from "@/features/examples/examples-index-page";
import { pageMetadata } from "@/shared/seo/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Examples",
  description:
    "Ready-made tuicraft apps: live plan, PR review, deploy watch, git dashboard, test watcher and more.",
  path: "/examples/",
});

export default function Page() {
  return <ExamplesIndexPage />;
}

import type { MetadataRoute } from "next";
import { listDocs } from "@/features/docs/docs";
import { listExamples } from "@/shared/content/examples";
import { SITE_URL } from "@/shared/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/docs/", "/examples/"];
  const docs = listDocs().map((doc) => `/docs/${doc.slug}/`);
  const examples = listExamples().map((example) => `/examples/${example.name}/`);
  return [...pages, ...docs, ...examples].map((path) => ({ url: `${SITE_URL}${path}` }));
}

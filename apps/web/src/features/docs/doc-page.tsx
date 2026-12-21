import { IconPencil } from "@tabler/icons-react";
import { REPO_URL } from "@/shared/site";
import { DocPager } from "./components/doc-pager";
import { DocsShell } from "./components/docs-shell";
import { MarkdownContent } from "./components/markdown";
import { type Doc, listDocs, neighbours } from "./docs";

export function DocPage({ doc }: { doc: Doc }) {
  return (
    <DocsShell docs={listDocs()} active={doc.slug}>
      <article>
        <MarkdownContent source={doc.content} />
      </article>
      <a
        href={`${REPO_URL}/blob/main/docs/${doc.slug}.md`}
        className="mt-12 inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink"
      >
        <IconPencil size={14} stroke={1.75} aria-hidden />
        Edit this page on GitHub
      </a>
      <DocPager {...neighbours(doc.slug)} />
    </DocsShell>
  );
}

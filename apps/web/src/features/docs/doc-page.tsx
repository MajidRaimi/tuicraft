import "./styles/docs.css";
import { REPO_URL } from "@/shared/site";
import { DocPager } from "./components/doc-pager";
import { DocToc } from "./components/doc-toc";
import { DocsShell } from "./components/docs-shell";
import { MarkdownContent } from "./components/markdown";
import type { Doc } from "./docs";
import { docGroups, neighbours } from "./docs-nav";

export function DocPage({ doc }: { doc: Doc }) {
  return (
    <DocsShell groups={docGroups()} active={doc.slug} aside={<DocToc sections={doc.sections} />}>
      <article className="doc-article">
        <header className="doc-head">
          <h1>{doc.title}</h1>
          {doc.description ? <p className="doc-lede">{doc.description}</p> : null}
        </header>
        <MarkdownContent source={doc.content} />
      </article>
      <footer className="doc-foot">
        <a href={`${REPO_URL}/blob/main/docs/${doc.slug}.md`} className="doc-edit">
          Edit this page on GitHub
        </a>
        <DocPager {...neighbours(doc.slug)} />
      </footer>
    </DocsShell>
  );
}

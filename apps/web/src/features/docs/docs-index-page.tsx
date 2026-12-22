import "./styles/docs.css";
import Link from "next/link";
import { DocsShell } from "./components/docs-shell";
import { docPath } from "./doc-paths";
import { docGroups } from "./docs-nav";

const groupId = (title: string) => `docs-${title.toLowerCase().replace(/\s+/g, "-")}`;

export function DocsIndexPage() {
  const groups = docGroups();
  return (
    <DocsShell groups={groups}>
      <header className="doc-head">
        <h1>
          Documentation. <span className="doc-tone">Install it, write an app, get answers back.</span>
        </h1>
      </header>
      {groups.length === 0 ? (
        <p className="doc-empty">The docs folder is empty in this build.</p>
      ) : (
        <div className="doc-index">
          {groups.map((group) => (
            <section key={group.title} className="doc-index-group" aria-labelledby={groupId(group.title)}>
              <h2 id={groupId(group.title)} className="doc-nav-title">
                {group.title}
              </h2>
              <ul>
                {group.docs.map((doc) => (
                  <li key={doc.slug}>
                    <Link href={docPath(doc.slug)} className="doc-index-link">
                      <span className="doc-index-title">{doc.title}</span>
                      <span className="doc-index-desc">{doc.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </DocsShell>
  );
}

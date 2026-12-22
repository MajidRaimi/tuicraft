import Link from "next/link";
import { docPath } from "../doc-paths";
import type { DocGroup } from "../docs-nav";

interface DocSidebarProps {
  groups: DocGroup[];
  active?: string | undefined;
}

function DocLinks({ groups, active }: DocSidebarProps) {
  return (
    <div className="doc-nav-groups">
      {groups.map((group) => (
        <div key={group.title} className="doc-nav-group">
          <p className="doc-nav-title">{group.title}</p>
          <ul>
            {group.docs.map((doc) => (
              <li key={doc.slug}>
                <Link href={docPath(doc.slug)} aria-current={doc.slug === active ? "page" : undefined}>
                  {doc.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function DocSidebar({ groups, active }: DocSidebarProps) {
  const current = groups.flatMap((group) => group.docs).find((doc) => doc.slug === active);
  return (
    <>
      <details className="doc-nav-compact">
        <summary>
          <span className="doc-nav-title">Docs</span>
          <span className="doc-nav-current">{current ? current.title : "All pages"}</span>
          <span className="doc-nav-chevron" aria-hidden="true" />
        </summary>
        <nav aria-label="Docs">
          <DocLinks groups={groups} active={active} />
        </nav>
      </details>
      <nav aria-label="Docs" className="doc-nav-full">
        <DocLinks groups={groups} active={active} />
      </nav>
    </>
  );
}

import type { ReactNode } from "react";
import type { DocGroup } from "../docs-nav";
import { DocSidebar } from "./doc-sidebar";

interface DocsShellProps {
  groups: DocGroup[];
  active?: string | undefined;
  aside?: ReactNode;
  children: ReactNode;
}

export function DocsShell({ groups, active, aside, children }: DocsShellProps) {
  return (
    <div className="docs" data-has-aside={aside ? "" : undefined}>
      <aside className="docs-side" aria-label="Docs navigation">
        <DocSidebar groups={groups} active={active} />
      </aside>
      <div className="docs-main">{children}</div>
      {aside ? (
        <aside className="docs-aside" aria-label="On this page">
          {aside}
        </aside>
      ) : null}
    </div>
  );
}

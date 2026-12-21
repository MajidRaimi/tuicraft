import type { ReactNode } from "react";
import type { Doc } from "../docs";
import { DocSidebar } from "./doc-sidebar";

interface DocsShellProps {
  docs: Doc[];
  active?: string | undefined;
  children: ReactNode;
}

export function DocsShell({ docs, active, children }: DocsShellProps) {
  return (
    <div className="mx-auto grid max-w-[84rem] gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14 lg:py-14">
      <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
        <DocSidebar docs={docs} active={active} />
      </aside>
      <div className="min-w-0 max-w-[46rem]">{children}</div>
    </div>
  );
}

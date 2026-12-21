import { IconChevronDown } from "@tabler/icons-react";
import Link from "next/link";
import type { Doc } from "../docs";

interface DocSidebarProps {
  docs: Doc[];
  active?: string | undefined;
}

function DocLinks({ docs, active }: DocSidebarProps) {
  return (
    <ul className="space-y-0.5">
      {docs.map((doc) => (
        <li key={doc.slug}>
          <Link
            href={`/docs/${doc.slug}/`}
            aria-current={doc.slug === active ? "page" : undefined}
            className={`block rounded-md border-l-2 px-3 py-1.5 text-sm transition-colors ${
              doc.slug === active
                ? "border-spark bg-surface font-bold text-ink"
                : "border-transparent text-soft hover:bg-surface hover:text-ink"
            }`}
          >
            {doc.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DocSidebar({ docs, active }: DocSidebarProps) {
  const current = docs.find((doc) => doc.slug === active);
  return (
    <>
      <details className="group rounded-[10px] border border-line lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
          {current ? current.title : "All docs"}
          <IconChevronDown
            size={16}
            stroke={2}
            className="transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <nav aria-label="Docs" className="border-t border-line p-2">
          <DocLinks docs={docs} active={active} />
        </nav>
      </details>
      <nav aria-label="Docs" className="hidden lg:block">
        <p className="mb-3 px-3 text-xs font-bold text-muted">Documentation</p>
        <DocLinks docs={docs} active={active} />
      </nav>
    </>
  );
}

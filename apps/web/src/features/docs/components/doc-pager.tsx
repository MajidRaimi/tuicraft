import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";
import type { DocNeighbours } from "../docs";

export function DocPager({ previous, next }: DocNeighbours) {
  return (
    <nav
      aria-label="Previous and next page"
      className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2"
    >
      {previous ? (
        <Link
          href={`/docs/${previous.slug}/`}
          className="group rounded-[10px] border border-line px-4 py-3 transition-colors hover:border-ink"
        >
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <IconArrowLeft size={14} stroke={2} aria-hidden />
            Previous
          </span>
          <span className="mt-1 block font-bold">{previous.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          href={`/docs/${next.slug}/`}
          className="group rounded-[10px] border border-line px-4 py-3 text-right transition-colors hover:border-ink"
        >
          <span className="flex items-center justify-end gap-1.5 text-xs text-muted">
            Next
            <IconArrowRight size={14} stroke={2} aria-hidden />
          </span>
          <span className="mt-1 block font-bold">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}

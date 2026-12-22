import Link from "next/link";
import { docPath } from "../doc-paths";
import type { DocNeighbours } from "../docs-nav";

export function DocPager({ previous, next }: DocNeighbours) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Previous and next page" className="doc-pager">
      {previous ? (
        <Link href={docPath(previous.slug)} className="doc-pager-link" rel="prev">
          <span className="doc-pager-dir">
            <span aria-hidden="true">←</span> Previous
          </span>
          <span className="doc-pager-title">{previous.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={docPath(next.slug)} className="doc-pager-link doc-pager-next" rel="next">
          <span className="doc-pager-dir">
            Next <span aria-hidden="true">→</span>
          </span>
          <span className="doc-pager-title">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}

import Link from "next/link";
import { findShowcase } from "@/shared/content/showcase";
import { examplePath } from "../example-meta";
import type { ExampleNeighbours } from "../example-order";

function labelOf(name: string, title: string): string {
  return findShowcase(name)?.label ?? title;
}

export function ExamplePager({ previous, next }: ExampleNeighbours) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Previous and next example" className="ex-pager">
      {previous ? (
        <Link href={examplePath(previous.name)} className="ex-pager-link" rel="prev">
          <span className="ex-pager-dir">
            <span aria-hidden="true">←</span> Previous
          </span>
          <span className="ex-pager-title">{labelOf(previous.name, previous.title)}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={examplePath(next.name)} className="ex-pager-link ex-pager-next" rel="next">
          <span className="ex-pager-dir">
            Next <span aria-hidden="true">→</span>
          </span>
          <span className="ex-pager-title">{labelOf(next.name, next.title)}</span>
        </Link>
      ) : null}
    </nav>
  );
}

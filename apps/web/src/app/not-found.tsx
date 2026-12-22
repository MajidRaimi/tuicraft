import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  alternates: { canonical: null },
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="wrap">
      <div className="mx-auto flex max-w-[44rem] flex-col items-start py-28 sm:py-36">
        <p className="font-mono text-[12px] font-medium tracking-[0.08em] text-muted uppercase">
          <bdi>404</bdi> · not found
        </p>
        <h1 className="mt-6 text-[clamp(40px,6vw,72px)] leading-[0.98] font-medium tracking-[-0.045em] text-balance">
          No page at this address. <span className="text-muted">It may have moved.</span>
        </h1>
        <p className="mt-6 max-w-[52ch] text-[18px] leading-[1.6] text-soft">
          Start from the docs or the examples, or go back to the home page.
        </p>
        <div className="mt-10 flex flex-wrap gap-2.5">
          <Link href="/docs/getting-started/" className="btn">
            Read the docs
          </Link>
          <Link href="/examples/" className="btn btn-quiet">
            See the examples
          </Link>
          <Link href="/" className="btn btn-quiet">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

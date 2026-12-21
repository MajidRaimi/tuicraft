import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  alternates: { canonical: null },
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[84rem] px-5 py-24 sm:px-8">
      <h1 className="text-3xl font-bold tracking-[-0.03em]">No page at this address</h1>
      <p className="mt-4 max-w-[56ch] leading-relaxed text-soft">
        The link may point to a page that moved. Start from the docs or the examples.
      </p>
      <div className="mt-8 flex gap-4 text-sm">
        <Link
          href="/docs/"
          className="font-medium underline decoration-spark decoration-[1.5px] underline-offset-4"
        >
          Docs
        </Link>
        <Link
          href="/examples/"
          className="font-medium underline decoration-spark decoration-[1.5px] underline-offset-4"
        >
          Examples
        </Link>
      </div>
    </div>
  );
}

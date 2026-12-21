import Link from "next/link";
import { DocsShell } from "./components/docs-shell";
import { listDocs } from "./docs";

export function DocsIndexPage() {
  const docs = listDocs();
  return (
    <DocsShell docs={docs}>
      <h1 className="text-[clamp(1.75rem,1.4rem+1.2vw,2.25rem)] leading-[1.15] font-bold tracking-[-0.03em]">
        Documentation
      </h1>
      <p className="mt-4 max-w-[60ch] leading-relaxed text-soft">
        How to install tuicraft, write an app, feed it live data and get answers back to your agent.
      </p>
      {docs.length === 0 ? (
        <p className="mt-10 text-sm text-muted">The docs folder is empty in this build.</p>
      ) : (
        <ul className="mt-10 divide-y divide-line border-y border-line">
          {docs.map((doc) => (
            <li key={doc.slug}>
              <Link href={`/docs/${doc.slug}/`} className="group block py-4">
                <span className="font-bold group-hover:text-spark-text">{doc.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-soft">{doc.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DocsShell>
  );
}

import Link from "next/link";
import { listExamples } from "@/shared/content/examples";
import { findShowcase } from "@/shared/content/showcase";

export function ExamplesIndexPage() {
  const examples = listExamples();
  return (
    <div className="mx-auto max-w-[84rem] px-5 py-10 sm:px-8 lg:py-14">
      <h1 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] leading-[1.1] font-bold tracking-[-0.04em]">
        Examples
      </h1>
      <p className="mt-4 max-w-[60ch] leading-relaxed text-soft">
        Ready-made apps from packages/tuicraft/examples. Each page shows the YAML next to a capture of what it
        renders.
      </p>
      <ul className="mt-10 grid gap-x-12 border-t border-line md:grid-cols-2">
        {examples.map((example) => {
          const entry = findShowcase(example.name);
          return (
            <li key={example.name} className="border-b border-line">
              <Link href={`/examples/${example.name}/`} className="group block py-5">
                <span className="flex items-baseline justify-between gap-4">
                  <span className="font-bold group-hover:text-spark-text">
                    {entry?.label ?? example.title}
                  </span>
                  <code className="shrink-0 text-xs text-muted">{example.name}.yaml</code>
                </span>
                <span className="mt-1.5 block text-sm leading-relaxed text-soft">
                  {entry?.summary ?? example.description}
                </span>
                {entry ? <span className="mt-2 block text-xs text-muted">Needs {entry.needs}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

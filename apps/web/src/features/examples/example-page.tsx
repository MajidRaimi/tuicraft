import { IconArrowLeft, IconBrandGithub } from "@tabler/icons-react";
import Link from "next/link";
import type { ExampleApp } from "@/shared/content/examples";
import { findShowcase } from "@/shared/content/showcase";
import { REPO_URL } from "@/shared/site";
import { ModeWindow } from "@/shared/terminal/components/mode-window";
import { hasModePair, loadModePair } from "@/shared/terminal/frames";
import { CodeBlock } from "@/shared/ui/code-block";
import { CommandLine } from "@/shared/ui/command-line";

const DEFAULT_OPEN = (name: string) => [`tuicraft open packages/tuicraft/examples/${name}.yaml`];

export function ExamplePage({ example }: { example: ExampleApp }) {
  const entry = findShowcase(example.name);
  const prefix = entry?.frames ?? example.name;
  const pair = hasModePair(prefix) ? loadModePair(prefix) : undefined;
  return (
    <div className="mx-auto max-w-[84rem] px-5 py-10 sm:px-8 lg:py-14">
      <Link href="/examples/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <IconArrowLeft size={15} stroke={2} aria-hidden />
        All examples
      </Link>
      <header className="mt-6 max-w-[48rem]">
        <h1 className="text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)] leading-[1.1] font-bold tracking-[-0.04em]">
          {example.title}
        </h1>
        <p className="mt-4 leading-relaxed text-soft">{example.description}</p>
        {entry ? <p className="mt-3 text-sm text-muted">Needs {entry.needs}.</p> : null}
      </header>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
        <div className="min-w-0">
          {pair ? (
            <>
              <ModeWindow
                pair={pair}
                frame={entry?.frame ?? 0}
                label={`${example.title} rendered by tuicraft`}
              />
              <p className="mt-3 text-xs leading-relaxed text-muted">
                A real capture of the sidecar, switched with the site theme.
                {pair.dark.sample ? ` ${pair.dark.sample}` : ""}
              </p>
            </>
          ) : (
            <p className="rounded-[10px] border border-line p-6 text-sm text-muted">
              No capture of this example yet. Open it to see it live.
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-6">
          <div>
            <h2 className="text-sm font-bold">Open it from a clone</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Uses the tuicraft alias from the{" "}
              <Link href="/#install" className="text-ink underline decoration-spark underline-offset-4">
                install steps
              </Link>
              .
            </p>
            <div className="mt-3">
              <CommandLine commands={entry?.open ?? DEFAULT_OPEN(example.name)} />
            </div>
          </div>
          <CodeBlock code={example.source} language="yaml" title={example.path} />
          <a
            href={`${REPO_URL}/blob/main/${example.path}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
          >
            <IconBrandGithub size={15} stroke={1.75} aria-hidden />
            View on GitHub
          </a>
        </div>
      </div>
    </div>
  );
}

import { IconArrowUpRight } from "@tabler/icons-react";
import Link from "next/link";
import { SHOWCASE } from "@/shared/content/showcase";
import { ModeWindow } from "@/shared/terminal/components/mode-window";
import { loadModePair } from "@/shared/terminal/frames";
import { Section } from "@/shared/ui/section";
import { UseCasePicker, type UseCaseTab } from "./use-case-picker";

function useCaseTabs(): UseCaseTab[] {
  return SHOWCASE.map((entry) => {
    const pair = loadModePair(entry.frames);
    return {
      name: entry.name,
      label: entry.label,
      needs: entry.needs,
      panel: (
        <div>
          <ModeWindow pair={pair} frame={entry.frame} label={`${entry.label} app rendered by tuicraft`} />
          <div className="mt-4 flex flex-col gap-3 text-sm sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-[60ch]">
              <p className="leading-relaxed text-soft">{entry.summary}</p>
              {pair.dark.sample ? (
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{pair.dark.sample}</p>
              ) : null}
            </div>
            <Link
              href={`/examples/${entry.name}/`}
              className="inline-flex shrink-0 items-center gap-1.5 font-medium text-ink underline decoration-spark decoration-[1.5px] underline-offset-4 hover:text-spark-text"
            >
              {entry.name}.yaml
              <IconArrowUpRight size={15} stroke={2} aria-hidden />
            </Link>
          </div>
        </div>
      ),
    };
  });
}

export function UseCases() {
  return (
    <Section
      id="examples"
      title="Nine apps you can open today"
      intro="Each one is a YAML file in the repository. Open it as it is, or ask the agent to adapt it to your project. Every screen below is a real capture of the tuicraft sidecar."
      className="py-20"
    >
      <UseCasePicker tabs={useCaseTabs()} />
    </Section>
  );
}

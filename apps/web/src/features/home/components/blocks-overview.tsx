import Link from "next/link";
import { loadCatalog } from "@/shared/content/catalog";
import { Section } from "@/shared/ui/section";
import { assertGrouped, BLOCK_GROUPS, SOURCE_DESCRIPTIONS } from "../block-groups";

export function BlocksOverview() {
  const catalog = loadCatalog();
  assertGrouped(catalog.blocks, catalog.containers);
  const leafCount = catalog.blocks.length;
  return (
    <Section
      id="blocks"
      title={`${leafCount} blocks, ${catalog.containers.length} containers, ${catalog.sources.length} kinds of live data`}
      intro="Most content and progress blocks bind to sources. Two-way blocks send your answer back. Unknown keys fail validation with the exact path, such as layout[2].table.columns, so a typo never fails silently."
      className="py-20"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <dl className="divide-y divide-line border-y border-line">
          {BLOCK_GROUPS.map((group) => (
            <div key={group.name} className="grid gap-2 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <dt>
                <span className="block text-sm font-bold">{group.name}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">{group.description}</span>
              </dt>
              <dd className="flex flex-wrap content-start gap-1.5">
                {group.members.map((member) => (
                  <code
                    key={member}
                    className="rounded-[4px] border border-line bg-surface px-2 py-0.5 text-[13px] text-ink"
                  >
                    {member}
                  </code>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <div>
          <h3 className="text-sm font-bold">Sources</h3>
          <ul className="mt-4 space-y-3">
            {catalog.sources.map((source) => (
              <li key={source} className="grid grid-cols-[4.5rem_1fr] gap-3 text-sm">
                <code className="text-spark-text">{source}</code>
                <span className="leading-relaxed text-soft">{SOURCE_DESCRIPTIONS[source] ?? ""}</span>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm leading-relaxed text-soft">
            Commands parse their output as JSON, text, lines or JSON lines, and a path such as{" "}
            <code className="text-ink">stats</code> picks one field out of it.{" "}
            <Link
              href="/docs/spec-reference/"
              className="font-medium text-ink underline decoration-spark decoration-[1.5px] underline-offset-4"
            >
              Read the spec reference
            </Link>
            .
          </p>
        </div>
      </div>
    </Section>
  );
}

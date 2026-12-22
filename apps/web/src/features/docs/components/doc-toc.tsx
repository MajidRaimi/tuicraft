import type { OutlineEntry } from "../outline/outline";

const MIN_SECTIONS = 3;

export function DocToc({ sections }: { sections: OutlineEntry[] }) {
  if (sections.length < MIN_SECTIONS) return null;
  return (
    <nav aria-label="On this page" className="doc-toc">
      <p className="doc-nav-title">On this page</p>
      <ul>
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>{section.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

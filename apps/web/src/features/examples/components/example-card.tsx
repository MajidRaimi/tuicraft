import Link from "next/link";
import type { ExampleApp } from "@/shared/content/examples";
import { loadExampleCapture, showcaseOf } from "../example-capture";
import { exampleLabelOf, examplePath } from "../example-meta";
import { CaptureWindow } from "./capture-window";

const THUMB_ROWS = 24;

interface ExampleCardProps {
  example: ExampleApp;
  featured?: boolean;
}

export function ExampleCard({ example, featured = false }: ExampleCardProps) {
  const entry = showcaseOf(example);
  const capture = loadExampleCapture(example, { rows: featured ? undefined : THUMB_ROWS });
  const label = exampleLabelOf(example);
  return (
    <li className="ex-card" data-featured={featured ? "" : undefined}>
      <Link href={examplePath(example.name)} className="ex-card-link">
        <div className="ex-card-shot" aria-hidden="true">
          {capture ? (
            <CaptureWindow capture={capture} title={example.title} label={`${label} preview`} compact />
          ) : (
            <span className="ex-card-empty">No capture yet</span>
          )}
        </div>
        <div className="ex-card-copy">
          <span className="ex-card-head">
            <span className="ex-card-title">{label}</span>
            <bdi className="ex-card-file">{example.name}.yaml</bdi>
          </span>
          <span className="ex-card-summary">{entry?.summary ?? example.description}</span>
          {entry ? (
            <span className="ex-needs">
              <span className="ex-needs-label">Needs</span>
              <span>{entry.needs}</span>
            </span>
          ) : null}
        </div>
      </Link>
    </li>
  );
}

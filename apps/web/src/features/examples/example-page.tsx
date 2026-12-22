import "./styles/examples.css";
import Link from "next/link";
import { type ExampleApp, listExamples } from "@/shared/content/examples";
import { CommandChip } from "@/shared/ui/command-chip";
import { CaptureWindow } from "./components/capture-window";
import { ExamplePager } from "./components/example-pager";
import { ExampleSource } from "./components/example-source";
import { loadExampleCapture, showcaseOf } from "./example-capture";
import { exampleFileUrl, exampleLabelOf, exampleOpenCommands } from "./example-meta";
import { exampleNeighbours } from "./example-order";

export function ExamplePage({ example }: { example: ExampleApp }) {
  const entry = showcaseOf(example);
  const capture = loadExampleCapture(example);
  const label = exampleLabelOf(example);
  return (
    <div className="ex-page">
      <Link href="/examples/" className="ex-back">
        <span aria-hidden="true">←</span> All examples
      </Link>
      <header className="ex-detail-head">
        <div>
          <h1>{label}</h1>
          <p className="ex-lede">{example.description}</p>
        </div>
        <dl className="ex-facts">
          <div>
            <dt>Needs</dt>
            <dd>{entry?.needs ?? "see the description"}</dd>
          </div>
          <div>
            <dt>Open it</dt>
            <dd>
              From a clone of the repository, with the CLI from the{" "}
              <Link href="/#install" prefetch={false}>
                install steps
              </Link>
              .
              <CommandChip commands={exampleOpenCommands(example)} label={`${label} command`} />
            </dd>
          </div>
        </dl>
      </header>
      <div className="ex-detail">
        <figure className="ex-detail-shot">
          {capture ? (
            <CaptureWindow
              capture={capture}
              title={example.title}
              label={`${label}: the tuicraft sidecar, captured.`}
            />
          ) : (
            <p className="ex-missing">No capture of this example yet. Open it to see it live.</p>
          )}
          <figcaption className="ex-caption">
            {capture?.sample ?? "A real capture of the sidecar."} The frame follows the site theme.
          </figcaption>
        </figure>
        <div className="ex-detail-source">
          <ExampleSource source={example.source} path={example.path} />
          <a href={exampleFileUrl(example)} className="ex-github">
            View the file on GitHub
          </a>
        </div>
      </div>
      <ExamplePager {...exampleNeighbours(listExamples(), example.name)} />
    </div>
  );
}

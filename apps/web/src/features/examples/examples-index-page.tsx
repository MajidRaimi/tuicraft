import "./styles/examples.css";
import { listExamples } from "@/shared/content/examples";
import { ExampleCard } from "./components/example-card";
import { orderedExamples } from "./example-order";

export function ExamplesIndexPage() {
  const [featured, ...rest] = orderedExamples(listExamples());
  return (
    <div className="ex-page">
      <header className="ex-head">
        <h1>
          Examples. <span className="ex-tone">Ready-made apps, each captured from the real sidecar.</span>
        </h1>
        <p className="ex-lede">
          Every one lives in <code>packages/tuicraft/examples</code>. Each page puts the YAML next to the
          frame it renders, with the command that opens it from a clone of the repository. Most also work when
          copied into your project's <code>.tuicraft/apps/</code> and opened by name. Session tree and
          Walkthrough read files that sit next to them, so open those two from the clone.
        </p>
      </header>
      <ul className="ex-grid">
        {featured ? <ExampleCard example={featured} featured /> : null}
        {rest.map((example) => (
          <ExampleCard key={example.name} example={example} />
        ))}
      </ul>
    </div>
  );
}

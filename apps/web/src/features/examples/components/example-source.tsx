import { highlight } from "@/shared/highlight/highlight";
import { CopyButton } from "@/shared/ui/copy-button";
import { KEYBOARD_SCROLL_TAB_INDEX } from "@/shared/ui/keyboard-scroll";

interface ExampleSourceProps {
  source: string;
  path: string;
}

export async function ExampleSource({ source, path }: ExampleSourceProps) {
  const code = source.replace(/\n+$/, "");
  const highlighted = await highlight(code, "yaml");
  const fileName = path.split("/").pop() ?? path;
  return (
    <figure className="ex-source">
      <figcaption className="ex-source-bar">
        <bdi className="ex-source-path">{path}</bdi>
        <CopyButton text={code} label={`Copy ${fileName}`} variant="chip" />
      </figcaption>
      <section
        className="ex-source-scroll"
        tabIndex={KEYBOARD_SCROLL_TAB_INDEX}
        aria-label={`${fileName} source`}
      >
        {highlighted}
      </section>
    </figure>
  );
}

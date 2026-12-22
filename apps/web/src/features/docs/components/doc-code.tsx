import { highlight } from "@/shared/highlight/highlight";
import { CopyButton } from "@/shared/ui/copy-button";
import { KEYBOARD_SCROLL_TAB_INDEX } from "@/shared/ui/keyboard-scroll";

interface DocCodeProps {
  code: string;
  language?: string | undefined;
}

const LANGUAGE_LABELS: Record<string, string> = {
  bash: "shell",
  sh: "shell",
  text: "text",
  yml: "yaml",
  ts: "typescript",
};

export async function DocCode({ code, language }: DocCodeProps) {
  const source = code.replace(/\n+$/, "");
  const label = LANGUAGE_LABELS[language ?? "text"] ?? language ?? "text";
  const highlighted = await highlight(source, language);
  return (
    <figure className="doc-code">
      <figcaption className="doc-code-bar">
        <span className="doc-code-lang">{label}</span>
        <CopyButton text={source} label={`Copy ${label} snippet`} variant="chip" />
      </figcaption>
      <div className="doc-code-scroll" tabIndex={KEYBOARD_SCROLL_TAB_INDEX}>
        {highlighted}
      </div>
    </figure>
  );
}

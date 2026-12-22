import type { ReactNode } from "react";
import { KEYBOARD_SCROLL_TAB_INDEX } from "@/shared/ui/keyboard-scroll";

type SampleLanguage = "yaml" | "session";

interface CodeSampleProps {
  source: string;
  language: SampleLanguage;
  label: string;
}

const YAML_KEY = /^(\s*(?:- )?)([A-Za-z][\w-]*)(:)(.*)$/;

function yamlLine(line: string): ReactNode {
  const match = YAML_KEY.exec(line);
  if (!match) return line;
  const [, indent, key, colon, rest] = match;
  return (
    <>
      {indent}
      <span className="k">{key}</span>
      {colon}
      {rest}
    </>
  );
}

function sessionLine(line: string): ReactNode {
  if (!line.startsWith("$ ")) return <span className="o">{line}</span>;
  return (
    <>
      <span className="p">$</span>
      {line.slice(1)}
    </>
  );
}

export function CodeSample({ source, language, label }: CodeSampleProps) {
  const render = language === "yaml" ? yamlLine : sessionLine;
  const lines = source.split("\n").map((text, number) => ({ text, id: `line-${number}` }));
  return (
    <pre className="code" tabIndex={KEYBOARD_SCROLL_TAB_INDEX} title={label}>
      <code>
        {lines.map((line) => (
          <span key={line.id} className="code-line">
            {render(line.text)}
          </span>
        ))}
      </code>
    </pre>
  );
}

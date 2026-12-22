import { CopyButton } from "./copy-button";
import { KEYBOARD_SCROLL_TAB_INDEX } from "./keyboard-scroll";

interface CommandChipProps {
  commands: readonly string[];
  label: string;
}

export function CommandChip({ commands, label }: CommandChipProps) {
  return (
    <div className="chip">
      <pre className="chip-code" tabIndex={KEYBOARD_SCROLL_TAB_INDEX}>
        <code>
          {commands.map((command) => (
            <span key={command} className="chip-line">
              <bdi>{command}</bdi>
            </span>
          ))}
        </code>
      </pre>
      <CopyButton text={commands.join("\n")} label={`Copy ${label.toLowerCase()}`} variant="chip" />
    </div>
  );
}

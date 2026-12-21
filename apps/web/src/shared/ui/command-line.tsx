import { CopyButton } from "./copy-button";

interface CommandLineProps {
  commands: readonly string[];
  prompt?: string;
}

export function CommandLine({ commands, prompt = "$" }: CommandLineProps) {
  const text = commands.join("\n");
  return (
    <div className="flex items-start justify-between gap-3 rounded-[10px] border border-line bg-surface py-2 pr-2 pl-4">
      <pre className="min-w-0 overflow-x-auto py-1 text-[13px] leading-[1.75]">
        {commands.map((command) => (
          <span key={command} className="block">
            {prompt ? <span className="text-muted select-none">{prompt} </span> : null}
            <bdi className="text-ink">{command}</bdi>
          </span>
        ))}
      </pre>
      <CopyButton text={text} label={commands.length > 1 ? "Copy commands" : "Copy command"} />
    </div>
  );
}

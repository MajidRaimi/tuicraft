import { CommandChip } from "@/shared/ui/command-chip";

interface CommandStackProps {
  commands: readonly string[];
  label: string;
}

export function CommandStack({ commands, label }: CommandStackProps) {
  return (
    <div className="cmd-stack">
      {commands.map((command, index) => (
        <CommandChip
          key={command}
          commands={[command]}
          label={commands.length > 1 ? `${label} ${index + 1} of ${commands.length}` : label}
        />
      ))}
    </div>
  );
}

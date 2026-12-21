import type { ReactNode } from "react";
import type { ThemeTokens } from "../../themes/types.ts";

interface PromptCardProps {
  prompt: string;
  tokens: ThemeTokens;
  active: boolean;
  sent: string | undefined;
  hint: string;
  children: ReactNode;
}

function Footer({ tokens, active, sent, hint }: Omit<PromptCardProps, "prompt" | "children">) {
  if (sent !== undefined) {
    return (
      <text fg={tokens.success}>
        {"✓ sent: "}
        <span fg={tokens.textMuted}>{sent}</span>
      </text>
    );
  }
  return active ? <text fg={tokens.textFaint}>{hint}</text> : null;
}

export function PromptCard({ prompt, tokens, active, sent, hint, children }: PromptCardProps) {
  return (
    <box
      flexDirection="column"
      border
      borderStyle="rounded"
      borderColor={active ? tokens.accent : tokens.border}
      paddingX={1}
    >
      <text fg={tokens.textStrong}>
        <strong>{prompt}</strong>
      </text>
      {children}
      <Footer tokens={tokens} active={active} sent={sent} hint={hint} />
    </box>
  );
}

export type OptionLook = Omit<OptionLineProps, "tokens" | "label">;

export function settledLook(chosen: boolean, tokens: ThemeTokens): OptionLook {
  return chosen
    ? { marker: "✓ ", markerColor: tokens.success, labelColor: tokens.textStrong, strong: true }
    : { marker: "  ", markerColor: tokens.textFaint, labelColor: tokens.textFaint, strong: false };
}

export interface OptionLineProps {
  tokens: ThemeTokens;
  marker: string;
  markerColor: string;
  label: string;
  labelColor: string;
  strong: boolean;
}

export function OptionLine({ tokens, marker, markerColor, label, labelColor, strong }: OptionLineProps) {
  return (
    <text fg={tokens.text}>
      <span fg={markerColor}>{marker}</span>
      <span fg={labelColor}>{strong ? <strong>{label}</strong> : label}</span>
    </text>
  );
}

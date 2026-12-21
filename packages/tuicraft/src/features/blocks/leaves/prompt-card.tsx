import type { ReactNode } from "react";
import type { ThemeTokens } from "../../themes/types.ts";

interface PromptCardProps {
  prompt: string;
  tokens: ThemeTokens;
  active: boolean;
  sent: string | undefined;
  preview?: string | undefined;
  hint: string;
  children: ReactNode;
}

type FooterProps = Omit<PromptCardProps, "prompt" | "children">;

export function MessagePreview({ text, tokens }: { text: string; tokens: ThemeTokens }) {
  return (
    <text fg={tokens.textFaint} wrapMode="word">
      {"sends: "}
      <span fg={tokens.text}>{text}</span>
    </text>
  );
}

function Footer({ tokens, active, sent, preview, hint }: FooterProps) {
  if (sent !== undefined) {
    return (
      <text fg={tokens.success} wrapMode="word">
        {"✓ sent: "}
        <span fg={tokens.textMuted}>{sent}</span>
      </text>
    );
  }
  if (!active) return null;
  return (
    <>
      {preview ? <MessagePreview text={preview} tokens={tokens} /> : null}
      <text fg={tokens.textFaint}>{hint}</text>
    </>
  );
}

export function PromptCard({ prompt, tokens, active, sent, preview, hint, children }: PromptCardProps) {
  return (
    <box
      flexDirection="column"
      border
      borderStyle="rounded"
      borderColor={active ? tokens.accent : tokens.border}
      paddingX={1}
      width="100%"
    >
      <text fg={tokens.textStrong}>
        <strong>{prompt}</strong>
      </text>
      {children}
      <Footer tokens={tokens} active={active} sent={sent} preview={preview} hint={hint} />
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

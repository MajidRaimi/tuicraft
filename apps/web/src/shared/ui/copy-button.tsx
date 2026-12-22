"use client";

import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useCopy } from "../hooks/use-copy";

type CopyButtonVariant = "ghost" | "chip";

interface CopyButtonProps {
  text: string;
  label?: string;
  variant?: CopyButtonVariant;
}

const GHOST_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-muted transition-colors hover:bg-bg hover:text-ink";

export function CopyButton({ text, label = "Copy", variant = "ghost" }: CopyButtonProps) {
  const { copied, copy } = useCopy();
  if (variant === "chip") {
    return (
      <button
        type="button"
        className="chip-copy"
        data-done={copied ? "" : undefined}
        onClick={() => copy(text)}
        aria-label={copied ? `${label}: copied` : label}
      >
        <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => copy(text)}
      aria-label={copied ? "Copied" : label}
      className={GHOST_CLASS}
    >
      {copied ? (
        <IconCheck size={15} stroke={2} aria-hidden />
      ) : (
        <IconCopy size={15} stroke={1.75} aria-hidden />
      )}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

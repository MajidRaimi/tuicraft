"use client";

import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useCopy } from "../hooks/use-copy";

interface CopyButtonProps {
  text: string;
  label?: string;
}

export function CopyButton({ text, label = "Copy" }: CopyButtonProps) {
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      onClick={() => copy(text)}
      aria-label={copied ? "Copied" : label}
      className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-muted transition-colors hover:bg-bg hover:text-ink"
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

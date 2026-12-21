"use client";

import { useCallback, useEffect, useState } from "react";

const RESET_AFTER_MS = 1600;

export interface CopyState {
  copied: boolean;
  copy: (text: string) => void;
}

export function useCopy(): CopyState {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), RESET_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(
      () => setCopied(true),
      (error: unknown) => console.error("tuicraft.xyz: could not copy to the clipboard", error),
    );
  }, []);

  return { copied, copy };
}

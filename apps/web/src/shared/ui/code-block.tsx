import type { ReactNode } from "react";
import { highlight } from "../highlight/highlight";
import { CopyButton } from "./copy-button";

interface CodeBlockProps {
  code: string;
  language?: string | undefined;
  title?: ReactNode;
  className?: string;
}

export async function CodeBlock({ code, language, title, className = "" }: CodeBlockProps) {
  const trimmed = code.replace(/\n+$/, "");
  const highlighted = await highlight(trimmed, language);
  return (
    <div className={`overflow-hidden rounded-[10px] border border-line bg-surface ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line py-1 pr-1 pl-4">
        <span className="truncate text-xs text-muted">{title ?? language ?? "text"}</span>
        <CopyButton text={trimmed} label={`Copy ${typeof title === "string" ? title : "code"}`} />
      </div>
      <div className="overflow-x-auto px-4 py-3.5 text-[13px] leading-[1.7] [&_pre]:bg-transparent">
        {highlighted}
      </div>
    </div>
  );
}

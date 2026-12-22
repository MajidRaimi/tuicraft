import type { ElementType } from "react";

interface RawHtmlProps {
  as?: ElementType;
  html: string;
  className?: string | undefined;
  hidden?: boolean;
}

export function RawHtml({ as: Tag = "div", html, className, hidden = true }: RawHtmlProps) {
  return (
    <Tag className={className} aria-hidden={hidden || undefined} dangerouslySetInnerHTML={{ __html: html }} />
  );
}

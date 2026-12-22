import type { ReactNode } from "react";

interface WindowChromeProps {
  title: ReactNode;
  className?: string | undefined;
  children: ReactNode;
}

export function WindowChrome({ title, className, children }: WindowChromeProps) {
  return (
    <div className={["window", className].filter(Boolean).join(" ")}>
      <div className="window-bar">
        <span className="window-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="window-title">{title}</span>
        <span />
      </div>
      {children}
    </div>
  );
}

import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Section({ id, title, intro, children, className = "" }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`mx-auto max-w-[84rem] px-5 sm:px-8 ${className}`}
    >
      <h2
        id={`${id}-title`}
        className="max-w-[28ch] text-[clamp(1.5rem,1.1rem+1.4vw,2.25rem)] leading-[1.12] font-bold tracking-[-0.035em] text-balance"
      >
        {title}
      </h2>
      {intro ? <p className="mt-4 max-w-[62ch] leading-relaxed text-soft">{intro}</p> : null}
      <div className="mt-10">{children}</div>
    </section>
  );
}

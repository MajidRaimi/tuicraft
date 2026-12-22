"use client";

import { type ElementType, type ReactNode, useRef } from "react";
import { useHydrated } from "../hooks/use-hydrated";
import { useInView } from "../hooks/use-in-view";

interface RevealProps {
  as?: ElementType;
  className?: string | undefined;
  children: ReactNode;
  rootMargin?: string;
}

export function Reveal({
  as: Tag = "div",
  className,
  children,
  rootMargin = "0px 0px -10% 0px",
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const hydrated = useHydrated();
  const inView = useInView(ref, { once: true, rootMargin });
  const state = !hydrated ? undefined : inView ? "in" : "armed";
  return (
    <Tag ref={ref} className={className} data-reveal={state}>
      {children}
    </Tag>
  );
}

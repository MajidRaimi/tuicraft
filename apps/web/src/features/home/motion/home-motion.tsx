"use client";

import { type ReactNode, useRef } from "react";
import { useMotionRuntime } from "@/shared/motion/use-motion-runtime";
import { useGroupReveals } from "./use-group-reveals";
import { useHeadlineReveals } from "./use-headline-reveals";
import { useWindowReveals } from "./use-window-reveals";

interface HomeMotionProps {
  children: ReactNode;
}

export function HomeMotion({ children }: HomeMotionProps) {
  const scope = useRef<HTMLDivElement>(null);
  useMotionRuntime();
  useHeadlineReveals(scope);
  useGroupReveals(scope);
  useWindowReveals(scope);
  return (
    <div ref={scope} className="home-motion">
      {children}
    </div>
  );
}

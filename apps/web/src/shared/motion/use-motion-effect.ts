"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";
import type { MotionRuntime } from "./motion-runtime";
import { useMotionStore } from "./motion-store";

export type MotionCleanup = (() => void) | undefined;

export type MotionSetup<T extends HTMLElement> = (runtime: MotionRuntime, scope: T) => MotionCleanup;

export function useMotionEffect<T extends HTMLElement>(
  scope: RefObject<T | null>,
  setup: MotionSetup<T>,
): void {
  const runtime = useMotionStore((state) => state.runtime);
  const runSetup = useEffectEvent(setup);

  useEffect(() => {
    const element = scope.current;
    if (!runtime || !element) return;
    let cleanup: MotionCleanup;
    const context = runtime.gsap.context(() => {
      cleanup = runSetup(runtime, element);
    }, element);
    return () => {
      cleanup?.();
      context.revert();
    };
  }, [runtime, scope]);
}

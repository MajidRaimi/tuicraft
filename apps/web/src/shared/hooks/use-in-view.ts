"use client";

import { type RefObject, useEffect, useState } from "react";

interface InViewOptions {
  once?: boolean;
  rootMargin?: string;
}

export function useInView<T extends Element>(ref: RefObject<T | null>, options: InViewOptions = {}): boolean {
  const { once = false, rootMargin = "0px" } = options;
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setInView(visible);
        if (visible && once) observer.disconnect();
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, once, rootMargin]);

  return inView;
}

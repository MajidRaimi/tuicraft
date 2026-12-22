"use client";

import { useEffect } from "react";
import { useMediaQuery } from "../hooks/use-media-query";
import { MOTION_QUERY } from "./motion-queries";
import { useMotionStore } from "./motion-store";

const MOTION_OFF = "off";

export function useMotionRuntime(): void {
  const allowed = useMediaQuery(MOTION_QUERY);
  const attach = useMotionStore((state) => state.attach);
  const detach = useMotionStore((state) => state.detach);
  const fail = useMotionStore((state) => state.fail);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    import("./motion-runtime")
      .then(({ startMotion }) => {
        if (cancelled) return;
        const runtime = startMotion();
        stop = runtime.destroy;
        delete document.documentElement.dataset.motion;
        attach(runtime);
      })
      .catch((error: unknown) => {
        console.error("Scroll motion did not load, showing the static page", error);
        document.documentElement.dataset.motion = MOTION_OFF;
        fail();
      });
    return () => {
      cancelled = true;
      detach();
      stop?.();
    };
  }, [allowed, attach, detach, fail]);
}

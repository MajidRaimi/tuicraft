import { create } from "zustand";
import type { MotionRuntime } from "./motion-runtime";

interface MotionStore {
  runtime: MotionRuntime | null;
  failed: boolean;
  attach: (runtime: MotionRuntime) => void;
  detach: () => void;
  fail: () => void;
}

export const useMotionStore = create<MotionStore>((set) => ({
  runtime: null,
  failed: false,
  attach: (runtime) => set({ runtime, failed: false }),
  detach: () => set({ runtime: null }),
  fail: () => set({ runtime: null, failed: true }),
}));

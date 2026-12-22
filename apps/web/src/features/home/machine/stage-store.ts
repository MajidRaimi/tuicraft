import { create } from "zustand";
import { FINAL_STAGE } from "./timeline";

interface StageRequest {
  stage: number;
  nonce: number;
}

interface StageStore {
  stage: number;
  paused: boolean;
  request: StageRequest | null;
  showStage: (stage: number) => void;
  requestStage: (stage: number) => void;
  setPaused: (paused: boolean) => void;
}

export const useStageStore = create<StageStore>((set) => ({
  stage: FINAL_STAGE,
  paused: false,
  request: null,
  showStage: (stage) => set((state) => (state.stage === stage ? state : { stage })),
  requestStage: (stage) =>
    set((state) => ({ paused: true, request: { stage, nonce: (state.request?.nonce ?? 0) + 1 } })),
  setPaused: (paused) => set({ paused }),
}));

export const STAGE_READOUTS: readonly { key: string; value: string }[] = [
  { key: "agent", value: "writes .tuicraft/apps/plan.yaml" },
  { key: "cli", value: 'opened "Auth rollout", waiting for approval in the sidecar' },
  { key: "you", value: "Y allow and run" },
  { key: "cli", value: "updated steps in 1 app" },
  { key: "sidecar", value: "delivered: Ship phase 2 and report when it is live." },
];

export const STAGE_NAMES = ["Write", "Open", "Approve", "Live", "Answer"] as const;

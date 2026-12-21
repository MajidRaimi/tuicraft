import { createSourceHub } from "../sources/hub.ts";
import type { SourceHub } from "../sources/types.ts";
import type { AppSpec } from "../spec/schema.ts";
import { loadUserThemes } from "../themes/user-themes.ts";
import { fingerprint, type TrustItem, trustItems } from "../trust/fingerprint.ts";
import { approve, isTrusted } from "../trust/store.ts";

export interface OpenApp {
  name: string;
  spec: AppSpec;
  cwd: string;
  hub: SourceHub | null;
  trust: { items: TrustItem[]; hash: string; approved: boolean };
}

export interface SidecarState {
  apps: OpenApp[];
  active: number;
  status: { text: string; tone: "info" | "success" | "warning" | "danger" } | null;
}

export function createSidecarStore() {
  let state: SidecarState = { apps: [], active: 0, status: null };
  const listeners = new Set<() => void>();
  const commit = (next: SidecarState) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const start = (app: OpenApp): OpenApp => ({ ...app, hub: createSourceHub(app.spec.sources, app.cwd) });

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    open(name: string, spec: AppSpec, cwd: string): string {
      loadUserThemes(cwd);
      const items = trustItems(spec, cwd);
      const hash = fingerprint(items);
      const approved = items.length === 0 || isTrusted(hash);
      const draft: OpenApp = { name, spec, cwd, hub: null, trust: { items, hash, approved } };
      const app = approved ? start(draft) : draft;
      const existing = state.apps.findIndex((a) => a.name === name);
      const apps = [...state.apps];
      if (existing >= 0) {
        apps[existing]?.hub?.stop();
        apps[existing] = app;
      } else {
        apps.push(app);
      }
      commit({ ...state, apps, active: existing >= 0 ? existing : apps.length - 1 });
      return approved
        ? `opened "${spec.title}"`
        : `opened "${spec.title}", waiting for approval in the sidecar`;
    },
    approveActive() {
      const app = state.apps[state.active];
      if (!app || app.trust.approved) return;
      approve(app.trust.hash, app.spec.title);
      const apps = state.apps.map((a, i) =>
        i === state.active ? start({ ...a, trust: { ...a.trust, approved: true } }) : a,
      );
      commit({ ...state, apps });
    },
    closeActive() {
      const app = state.apps[state.active];
      app?.hub?.stop();
      const apps = state.apps.filter((_, i) => i !== state.active);
      commit({ ...state, apps, active: Math.max(0, Math.min(state.active, apps.length - 1)) });
    },
    select(delta: number) {
      if (!state.apps.length) return;
      commit({ ...state, active: (state.active + delta + state.apps.length) % state.apps.length });
    },
    push(source: string, value: unknown): number {
      return state.apps.reduce((count, app) => count + (app.hub?.push(source, value) ? 1 : 0), 0);
    },
    setStatus(status: SidecarState["status"]) {
      commit({ ...state, status });
    },
    stopAll() {
      for (const app of state.apps) app.hub?.stop();
    },
  };
}

export type SidecarStore = ReturnType<typeof createSidecarStore>;

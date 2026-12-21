import { type CustomBundler, stageCustomBundles } from "../blocks/leaves/custom-bundle.ts";
import { createSourceHub } from "../sources/hub.ts";
import type { SourceHub } from "../sources/types.ts";
import type { AppSpec } from "../spec/schema.ts";
import { loadUserThemes } from "../themes/user-themes.ts";
import { customDigests, fingerprint, type TrustItem, trustItems } from "../trust/fingerprint.ts";
import { approve, isTrusted } from "../trust/store.ts";

export const TRUST_ARM_MS = 800;

export interface OpenApp {
  name: string;
  spec: AppSpec;
  cwd: string;
  hub: SourceHub | null;
  trust: { items: TrustItem[]; hash: string; approved: boolean };
}

export interface TrustPrompt {
  name: string;
  hash: string;
  armsAt: number;
}

export interface SidecarState {
  apps: OpenApp[];
  active: number;
  status: { text: string; tone: "info" | "success" | "warning" | "danger" } | null;
  prompt: TrustPrompt | null;
}

export interface SidecarStoreOptions {
  now?: () => number;
  bundle?: CustomBundler;
}

function pendingApp(state: SidecarState): OpenApp | undefined {
  const app = state.apps[state.active];
  return app && !app.trust.approved ? app : undefined;
}

export function nextPrompt(
  previous: TrustPrompt | null,
  state: SidecarState,
  now: number,
): TrustPrompt | null {
  const app = pendingApp(state);
  if (!app) return null;
  if (previous?.name === app.name && previous.hash === app.trust.hash) return previous;
  return { name: app.name, hash: app.trust.hash, armsAt: now + TRUST_ARM_MS };
}

function replaceApp(apps: OpenApp[], app: OpenApp): { apps: OpenApp[]; index: number } {
  const existing = apps.findIndex((a) => a.name === app.name);
  if (existing < 0) return { apps: [...apps, app], index: apps.length };
  apps[existing]?.hub?.stop();
  return { apps: apps.map((a, i) => (i === existing ? app : a)), index: existing };
}

export function createSidecarStore({ now = Date.now, bundle }: SidecarStoreOptions = {}) {
  let state: SidecarState = { apps: [], active: 0, status: null, prompt: null };
  const listeners = new Set<() => void>();
  const commit = (next: SidecarState) => {
    state = { ...next, prompt: nextPrompt(next.prompt, next, now()) };
    for (const listener of listeners) listener();
  };
  const rearm = () => {
    if (state.prompt) commit({ ...state, prompt: null });
  };

  const start = (app: OpenApp): OpenApp => ({ ...app, hub: createSourceHub(app.spec.sources, app.cwd) });

  const isTrustArmed = (): boolean => state.prompt !== null && now() >= state.prompt.armsAt;

  const approveActive = () => {
    const app = pendingApp(state);
    if (!app) return;
    approve(app.trust.hash, app.spec.title);
    const apps = state.apps.map((a, i) =>
      i === state.active ? start({ ...a, trust: { ...a.trust, approved: true } }) : a,
    );
    commit({ ...state, apps });
  };

  const closeActive = () => {
    const app = state.apps[state.active];
    app?.hub?.stop();
    const apps = state.apps.filter((_, i) => i !== state.active);
    commit({ ...state, apps, active: Math.max(0, Math.min(state.active, apps.length - 1)) });
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async open(name: string, spec: AppSpec, cwd: string): Promise<string> {
      loadUserThemes(cwd);
      const digests = await customDigests(spec, cwd, bundle);
      const items = trustItems(spec, cwd, digests);
      const hash = fingerprint(items);
      stageCustomBundles(hash, digests);
      const approved = items.length === 0 || isTrusted(hash);
      const draft: OpenApp = { name, spec, cwd, hub: null, trust: { items, hash, approved } };
      const { apps, index } = replaceApp(state.apps, approved ? start(draft) : draft);
      commit({ ...state, apps, active: index });
      return approved
        ? `opened "${spec.title}"`
        : `opened "${spec.title}", waiting for approval in the sidecar`;
    },
    isTrustArmed,
    answerTrust(allow: boolean): boolean {
      if (!pendingApp(state)) return false;
      if (!isTrustArmed()) {
        rearm();
        return false;
      }
      if (allow) approveActive();
      else closeActive();
      return true;
    },
    closeActive,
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

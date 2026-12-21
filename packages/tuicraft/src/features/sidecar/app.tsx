import { useKeyboard, useTerminalDimensions } from "@opentui/react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { findNode, focusOrder } from "../blocks/focus.ts";
import { Layout } from "../blocks/layout.tsx";
import { resolveTheme } from "../themes/registry.ts";
import type { SidecarStore } from "./store.ts";
import { TrustScreen } from "./trust-screen.tsx";
import { usePaneWidth } from "./use-pane-width.ts";
import { useThemeMode } from "./use-theme-mode.ts";
import { useTick } from "./use-tick.ts";

const LAYOUT_GUTTER = 3;
const MIN_LAYOUT_WIDTH = 20;

interface SidecarAppProps {
  store: SidecarStore;
  send: (app: string, text: string) => void;
}

export function SidecarApp({ store, send }: SidecarAppProps) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const mode = useThemeMode();
  const tick = useTick(110);
  const terminal = useTerminalDimensions();
  const pane = usePaneWidth(Math.max(MIN_LAYOUT_WIDTH, terminal.width - LAYOUT_GUTTER));
  const [focusIndex, setFocusIndex] = useState(0);
  const app = state.apps[state.active];
  const theme = resolveTheme(app?.spec.theme, mode);
  const { tokens } = theme;
  const focusIds = useMemo(() => (app ? focusOrder(app.spec.layout) : []), [app]);

  const cycleFocus = (delta: number) => {
    if (focusIds.length) setFocusIndex((i) => (i + delta + focusIds.length) % focusIds.length);
  };
  const switchApp = (delta: number) => {
    store.select(delta);
    setFocusIndex(0);
  };

  const trustKeys: Record<string, () => void> = {
    y: () => store.answerTrust(true),
    n: () => store.answerTrust(false),
  };
  const appKeys: Record<string, () => void> = {
    tab: () => cycleFocus(1),
    "shift+tab": () => cycleFocus(-1),
    "]": () => switchApp(1),
    "[": () => switchApp(-1),
    "ctrl+w": store.closeActive,
  };

  const focusedNode = app ? findNode(app.spec.layout, focusIds[focusIndex]) : undefined;
  const typing = focusedNode?.kind === "leaf" && focusedNode.type === "input";
  const typingSafeKeys = new Set(["tab", "shift+tab", "ctrl+w"]);

  useKeyboard((key) => {
    const combo = `${key.ctrl ? "ctrl+" : ""}${key.shift ? "shift+" : ""}${key.name}`;
    const table = app && !app.trust.approved ? trustKeys : appKeys;
    if (typing && table === appKeys && !typingSafeKeys.has(combo)) return;
    table[combo]?.();
  });

  const statusColor = state.status ? tokens[state.status.tone] : tokens.textMuted;

  return (
    <box flexDirection="column" width="100%" height="100%" padding={1}>
      <box flexDirection="row" gap={1} flexShrink={0}>
        <text fg={tokens.accent}>
          <strong>tuicraft</strong>
        </text>
        {state.apps.map((a, index) => (
          <text key={a.name} fg={index === state.active ? tokens.textStrong : tokens.textMuted}>
            {index === state.active ? `[${index + 1} ${a.spec.title}]` : ` ${index + 1} ${a.spec.title} `}
          </text>
        ))}
      </box>
      <scrollbox flexGrow={1} marginTop={1} width="100%">
        <box ref={pane.ref} onSizeChange={pane.onSizeChange} width="100%" flexDirection="column">
          {!app ? (
            <text fg={tokens.textMuted}>Waiting for an app. Run: tuicraft open plan.yaml</text>
          ) : !app.trust.approved ? (
            <TrustScreen
              title={app.spec.title}
              items={app.trust.items}
              armed={store.isTrustArmed()}
              tokens={tokens}
            />
          ) : app.hub ? (
            <Layout
              nodes={app.spec.layout}
              hub={app.hub}
              focusedId={focusIds[focusIndex]}
              context={{
                theme,
                cwd: app.cwd,
                appRevision: app.trust.hash,
                width: Math.max(MIN_LAYOUT_WIDTH, pane.width),
                tick,
                actions: { send: (text) => send(app.name, text) },
              }}
            />
          ) : null}
        </box>
      </scrollbox>
      <box flexDirection="row" flexShrink={0}>
        <text fg={statusColor}>{state.status?.text ?? ""}</text>
        <box flexGrow={1} />
        <text fg={tokens.textFaint}>tab focus · [ ] apps · ctrl+w close</text>
      </box>
    </box>
  );
}

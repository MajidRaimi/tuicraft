import { useKeyboard } from "@opentui/react";
import { type ReactNode, useMemo, useState } from "react";
import type { SourceHub, SourceState } from "../sources/types.ts";
import type { BlockNode, LeafType } from "../spec/schema.ts";
import type { ThemeTokens } from "../themes/types.ts";
import { capturesTyping, keyboardTabsId, tabIndexOf } from "./focus.ts";
import { leafFor } from "./registry.ts";
import { atPath, bindingOf, truncate } from "./resolve.ts";
import type { BlockContext, LeafBlockProps } from "./types.ts";
import { useSource } from "./use-source.ts";

export const STACK_BELOW = 70;
export const MIN_COLUMN_WIDTH = 20;
const COLUMN_GAP = 2;
const STACK_GAP = 1;
const CARD_CHROME = 4;
const TAB_KEYS = 9;

type LayoutContext = Omit<BlockContext, "focused">;
type NodeOf<K extends BlockNode["kind"]> = Extract<BlockNode, { kind: K }>;

interface LayoutProps {
  nodes: BlockNode[];
  hub: SourceHub;
  context: LayoutContext;
  focusedId: string | undefined;
}

interface BranchProps {
  hub: SourceHub;
  context: LayoutContext;
  focusedId: string | undefined;
  keyTabsId: string | undefined;
}

export function splitWidth(width: number, count: number, gap = COLUMN_GAP): number[] {
  const usable = Math.max(count, width - gap * (count - 1));
  const base = Math.floor(usable / count);
  const extra = usable - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < extra ? 1 : 0));
}

export function shouldStack(width: number, count: number): boolean {
  return width < STACK_BELOW || (width - COLUMN_GAP * (count - 1)) / count < MIN_COLUMN_WIDTH;
}

export function digitIndex(name: string): number | undefined {
  return /^[1-9]$/.test(name) ? Number(name) - 1 : undefined;
}

interface TabSelectionInput {
  count: number;
  focusedId: string | undefined;
  focusTab: number;
  listening: boolean;
}

function useTabSelection({ count, focusedId, focusTab, listening }: TabSelectionInput): number {
  const [selected, setSelected] = useState(0);
  const [followedFocus, setFollowedFocus] = useState(focusedId);
  if (focusedId !== followedFocus) {
    setFollowedFocus(focusedId);
    if (focusTab >= 0) setSelected(focusTab);
  }
  useKeyboard((key) => {
    const index = digitIndex(key.name);
    if (listening && index !== undefined && index < count) setSelected(index);
  });
  return Math.min(selected, Math.max(0, count - 1));
}

export function sourceFailure(bind: string | undefined, source: SourceState | undefined): string | undefined {
  if (!bind || source?.status !== "error") return undefined;
  return `✕ ${bind} failed: ${source.error ?? "unknown error"}`;
}

function Leaf({ node, hub, context, focusedId }: BranchProps & { node: NodeOf<"leaf"> }) {
  const { bind, path } = bindingOf(node.props);
  const source = useSource(hub, bind);
  const Block = leafFor(node.type) as (input: LeafBlockProps<LeafType>) => ReactNode;
  const failure = sourceFailure(bind, source);
  return (
    <box flexDirection="column" width="100%">
      {failure ? (
        <text fg={context.theme.tokens.danger} wrapMode="word">
          {failure}
        </text>
      ) : null}
      <Block
        props={node.props}
        data={atPath(source?.value, path)}
        source={source}
        context={{ ...context, focused: focusedId === node.id }}
      />
    </box>
  );
}

function Columns({ node, ...branch }: BranchProps & { node: NodeOf<"columns"> }) {
  const { width } = branch.context;
  const stacked = shouldStack(width, node.children.length);
  const widths = stacked ? node.children.map(() => width) : splitWidth(width, node.children.length);
  const columns = node.children.map((child, index) => ({ child, width: widths[index] ?? width }));
  return (
    <box flexDirection={stacked ? "column" : "row"} gap={stacked ? STACK_GAP : COLUMN_GAP} width="100%">
      {columns.map((column) => (
        <box key={column.child.id} width={column.width} flexDirection="column">
          <Node node={column.child} {...branch} context={{ ...branch.context, width: column.width }} />
        </box>
      ))}
    </box>
  );
}

function Card({ node, ...branch }: BranchProps & { node: NodeOf<"card"> }) {
  const { tokens } = branch.context.theme;
  const inner = Math.max(1, branch.context.width - CARD_CHROME);
  return (
    <box
      border
      borderStyle="rounded"
      borderColor={tokens.border}
      titleColor={tokens.textMuted}
      paddingX={1}
      flexDirection="column"
      width="100%"
      {...(node.title ? { title: ` ${truncate(node.title, inner - 2)} ` } : {})}
    >
      <Stack nodes={node.children} {...branch} context={{ ...branch.context, width: inner }} />
    </box>
  );
}

interface TabBarProps {
  titles: string[];
  active: number;
  width: number;
  tokens: ThemeTokens;
}

function TabBar({ titles, active, width, tokens }: TabBarProps) {
  const tabs = titles.map((title, index) => ({
    key: `${index}:${title}`,
    label: ` ${truncate(index < TAB_KEYS ? `${index + 1} ${title}` : title, width - 2)} `,
    active: index === active,
  }));
  return (
    <box flexDirection="column">
      <box flexDirection="row" flexWrap="wrap">
        {tabs.map((tab) =>
          tab.active ? (
            <text key={tab.key} fg={tokens.onAccent} bg={tokens.accent}>
              <strong>{tab.label}</strong>
            </text>
          ) : (
            <text key={tab.key} fg={tokens.textMuted}>
              {tab.label}
            </text>
          ),
        )}
      </box>
      <text fg={tokens.border}>{"─".repeat(Math.max(0, width))}</text>
    </box>
  );
}

function Tabs({ node, ...branch }: BranchProps & { node: NodeOf<"tabs"> }) {
  const focusTab = tabIndexOf(node, branch.focusedId);
  const active = useTabSelection({
    count: node.tabs.length,
    focusedId: branch.focusedId,
    focusTab,
    listening: branch.keyTabsId === node.id,
  });
  const panes = node.tabs.map((tab, index) => ({
    key: `${index}:${tab.title}`,
    tab,
    visible: index === active,
  }));
  return (
    <box flexDirection="column" width="100%">
      <TabBar
        titles={node.tabs.map((tab) => tab.title)}
        active={active}
        width={branch.context.width}
        tokens={branch.context.theme.tokens}
      />
      {panes.map((pane) => (
        <box key={pane.key} visible={pane.visible} flexDirection="column" marginTop={1} width="100%">
          <Stack
            nodes={pane.tab.children}
            {...branch}
            focusedId={pane.visible ? branch.focusedId : undefined}
          />
        </box>
      ))}
    </box>
  );
}

function Node({ node, ...branch }: BranchProps & { node: BlockNode }) {
  switch (node.kind) {
    case "leaf":
      return <Leaf node={node} {...branch} />;
    case "columns":
      return <Columns node={node} {...branch} />;
    case "rows":
      return <Stack nodes={node.children} {...branch} />;
    case "card":
      return <Card node={node} {...branch} />;
    case "tabs":
      return <Tabs node={node} {...branch} />;
  }
}

function Stack({ nodes, ...branch }: BranchProps & { nodes: BlockNode[] }) {
  return (
    <box flexDirection="column" gap={STACK_GAP} width="100%">
      {nodes.map((node) => (
        <Node key={node.id} node={node} {...branch} />
      ))}
    </box>
  );
}

export function Layout({ nodes, hub, context, focusedId }: LayoutProps) {
  const keyTabsId = useMemo(
    () => (capturesTyping(nodes, focusedId) ? undefined : keyboardTabsId(nodes, focusedId)),
    [nodes, focusedId],
  );
  return <Stack nodes={nodes} hub={hub} context={context} focusedId={focusedId} keyTabsId={keyTabsId} />;
}

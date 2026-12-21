import type { ReactNode } from "react";
import type { SourceHub } from "../sources/types.ts";
import type { BlockNode, LeafType } from "../spec/schema.ts";
import { leafFor } from "./registry.ts";
import { atPath } from "./resolve.ts";
import type { BlockContext, LeafBlockProps } from "./types.ts";
import { useSource } from "./use-source.ts";

interface LayoutProps {
  nodes: BlockNode[];
  hub: SourceHub;
  context: Omit<BlockContext, "focused">;
  focusedId: string | undefined;
}

function Leaf({
  node,
  hub,
  context,
  focusedId,
}: { node: Extract<BlockNode, { kind: "leaf" }> } & Omit<LayoutProps, "nodes">) {
  const { bind, path } = node.props as { bind?: string; path?: string };
  const source = useSource(hub, bind);
  const Block = leafFor(node.type) as (input: LeafBlockProps<LeafType>) => ReactNode;
  return (
    <Block
      props={node.props}
      data={atPath(source?.value, path)}
      source={source}
      context={{ ...context, focused: focusedId === node.id }}
    />
  );
}

function Node({ node, ...rest }: { node: BlockNode } & Omit<LayoutProps, "nodes">) {
  const { tokens } = rest.context.theme;
  if (node.kind === "leaf") return <Leaf node={node} {...rest} />;
  if (node.kind === "columns") {
    return (
      <box flexDirection="row" gap={2}>
        {node.children.map((child) => (
          <box key={child.id} flexGrow={1} flexBasis={0}>
            <Node node={child} {...rest} />
          </box>
        ))}
      </box>
    );
  }
  if (node.kind === "rows") return <Layout nodes={node.children} {...rest} />;
  if (node.kind === "card") {
    return (
      <box
        border
        borderStyle="rounded"
        borderColor={tokens.border}
        titleColor={tokens.textMuted}
        paddingX={1}
        {...(node.title ? { title: node.title } : {})}
      >
        <Layout nodes={node.children} {...rest} />
      </box>
    );
  }
  return (
    <box flexDirection="column">
      {node.tabs.map((tab) => (
        <box key={tab.title} flexDirection="column">
          <text fg={tokens.accent}>{tab.title}</text>
          <Layout nodes={tab.children} {...rest} />
        </box>
      ))}
    </box>
  );
}

export function Layout({ nodes, ...rest }: LayoutProps) {
  return (
    <box flexDirection="column" gap={1}>
      {nodes.map((node) => (
        <Node key={node.id} node={node} {...rest} />
      ))}
    </box>
  );
}

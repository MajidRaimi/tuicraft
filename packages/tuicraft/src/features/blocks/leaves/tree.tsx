import type { SourceState } from "../../sources/types.ts";
import type { ThemeTokens } from "../../themes/types.ts";
import { RowsView } from "../grid/rows-view.tsx";
import { drawTree } from "../grid/tree-layout.ts";
import { type TreeNode, toTreeRoots } from "../grid/tree-model.ts";
import { useLaidOutWidth } from "../grid/use-laid-out-width.ts";
import type { LeafBlock } from "../types.ts";

const emptyMessage = (status: string | undefined): string =>
  status === "loading" ? "Loading tree…" : "No tree data yet";

const rootKey = (root: TreeNode, position: number): string => `${position}:${root.label}`;

function EmptyTree({ source, tokens }: { source: SourceState | undefined; tokens: ThemeTokens }) {
  return (
    <text fg={source?.status === "error" ? tokens.danger : tokens.textMuted}>
      {source?.error ?? emptyMessage(source?.status)}
    </text>
  );
}

export const Tree: LeafBlock<"tree"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const { ref, onSizeChange, width } = useLaidOutWidth(context.width);
  const roots = props.root ? [props.root] : toTreeRoots(data);
  const style = { tokens, tick: context.tick };
  return (
    <box ref={ref} onSizeChange={onSizeChange} flexDirection="column" gap={1}>
      {roots.length === 0 ? (
        <EmptyTree source={source} tokens={tokens} />
      ) : (
        roots.map((root, position) => (
          <RowsView
            key={rootKey(root, position)}
            rows={drawTree(root, width, props.layout ?? "auto", style)}
          />
        ))
      )}
    </box>
  );
};

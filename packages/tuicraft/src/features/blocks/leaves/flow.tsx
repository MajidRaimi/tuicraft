import { drawFlow } from "../grid/flow-layout.ts";
import { RowsView } from "../grid/rows-view.tsx";
import { useLaidOutWidth } from "../grid/use-laid-out-width.ts";
import type { LeafBlock } from "../types.ts";

export const Flow: LeafBlock<"flow"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const { ref, onSizeChange, width } = useLaidOutWidth(context.width);
  if (props.nodes.length === 0) {
    return <text fg={tokens.textMuted}>No steps in this flow yet</text>;
  }
  const flow = drawFlow(props.nodes, props.edges, width, { tokens, tick: context.tick });
  return (
    <box ref={ref} onSizeChange={onSizeChange} flexDirection="column">
      <RowsView rows={flow.rows} />
      <RowsView rows={flow.notes} />
    </box>
  );
};

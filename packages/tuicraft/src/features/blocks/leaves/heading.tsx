import type { LeafBlock } from "../types.ts";

export const Heading: LeafBlock<"heading"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const level = props.level ?? 1;
  const color = level === 1 ? tokens.textStrong : level === 2 ? tokens.text : tokens.textMuted;
  return (
    <text fg={color}>
      {level === 3 ? props.text : <strong>{level === 1 ? props.text.toUpperCase() : props.text}</strong>}
    </text>
  );
};

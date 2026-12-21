import type { LeafBlock } from "../types.ts";

export const Text: LeafBlock<"text"> = ({ props, data, context }) => {
  const value =
    props.text ?? (typeof data === "string" ? data : data === undefined ? "" : JSON.stringify(data));
  return <text fg={context.theme.tokens.text}>{value}</text>;
};

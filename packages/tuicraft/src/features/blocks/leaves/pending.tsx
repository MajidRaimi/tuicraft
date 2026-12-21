import type { LeafType } from "../../spec/schema.ts";
import type { LeafBlock } from "../types.ts";

export function pending<T extends LeafType>(type: T): LeafBlock<T> {
  return ({ context }) => (
    <text fg={context.theme.tokens.textFaint}>{`[${type} block arrives in the next build]`}</text>
  );
}

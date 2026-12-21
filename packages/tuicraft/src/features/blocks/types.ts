import type { ReactNode } from "react";
import type { SourceState } from "../sources/types.ts";
import type { LeafProps, LeafType } from "../spec/schema.ts";
import type { ResolvedTheme } from "../themes/types.ts";

export interface BlockActions {
  send(text: string): void;
}

export interface BlockContext {
  theme: ResolvedTheme;
  width: number;
  cwd: string;
  appRevision: string;
  focused: boolean;
  tick: number;
  actions: BlockActions;
}

export interface LeafBlockProps<T extends LeafType> {
  props: LeafProps<T>;
  data: unknown;
  source: SourceState | undefined;
  context: BlockContext;
}

export type LeafBlock<T extends LeafType> = (input: LeafBlockProps<T>) => ReactNode;

export type LeafRegistry = { [T in LeafType]: LeafBlock<T> };

export const FOCUSABLE_TYPES = ["approve", "choose", "multiselect", "input", "checklist"] as const;

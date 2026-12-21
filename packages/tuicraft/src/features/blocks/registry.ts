import { Approve } from "./leaves/approve.tsx";
import { Callout } from "./leaves/callout.tsx";
import { Checklist } from "./leaves/checklist.tsx";
import { Choose } from "./leaves/choose.tsx";
import { Code } from "./leaves/code.tsx";
import { Custom } from "./leaves/custom.tsx";
import { Diff } from "./leaves/diff.tsx";
import { Flow } from "./leaves/flow.tsx";
import { Heading } from "./leaves/heading.tsx";
import { Input } from "./leaves/input.tsx";
import { Log } from "./leaves/log.tsx";
import { MultiSelect } from "./leaves/multiselect.tsx";
import { Progress } from "./leaves/progress.tsx";
import { Sparkline } from "./leaves/sparkline.tsx";
import { Stats } from "./leaves/stats.tsx";
import { Steps } from "./leaves/steps.tsx";
import { Table } from "./leaves/table.tsx";
import { Text } from "./leaves/text.tsx";
import { Tree } from "./leaves/tree.tsx";
import type { LeafRegistry } from "./types.ts";

export const leafRegistry: LeafRegistry = {
  heading: Heading,
  text: Text,
  callout: Callout,
  steps: Steps,
  approve: Approve,
  table: Table,
  stats: Stats,
  code: Code,
  diff: Diff,
  checklist: Checklist,
  progress: Progress,
  sparkline: Sparkline,
  log: Log,
  tree: Tree,
  flow: Flow,
  choose: Choose,
  multiselect: MultiSelect,
  input: Input,
  custom: Custom,
};

export function leafFor<T extends keyof LeafRegistry>(type: T): LeafRegistry[T] {
  return leafRegistry[type];
}

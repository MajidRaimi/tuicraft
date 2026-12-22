import type { RawMeta } from "../hero/raw";
import type { AgentId } from "./profiles";

export interface AgentRawMeta extends RawMeta {
  agent: AgentId;
  tuicraft: string;
  model: string;
  doneCounts: string[];
}

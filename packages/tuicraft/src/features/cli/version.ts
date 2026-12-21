import { version } from "../../../package.json" with { type: "json" };

export const VERSION: string = version;

export const MINIMUM_RUNTIMES = { bun: "1.3.14", node: "26.4.0" } as const;

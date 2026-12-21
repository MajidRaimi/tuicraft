export type AdapterName = "rex" | "tmux" | "wezterm" | "kitty" | "zellij";

export const ADAPTER_NAMES: readonly AdapterName[] = ["rex", "tmux", "wezterm", "kitty", "zellij"];

export interface ExecResult {
  stdout: string;
  stderr: string;
  code: number;
}

export type Exec = (command: string, args: string[]) => Promise<ExecResult>;

export type Wait = (ms?: number) => Promise<void>;

export interface SplitRequest {
  command: string[];
  cwd: string;
  origin: string;
  label: string;
}

export interface Delivery {
  sent: boolean;
  confirmed: boolean;
  detail?: string | undefined;
}

export interface PaneAdapter {
  name: AdapterName;
  detect(env: NodeJS.ProcessEnv): boolean;
  originPane(env: NodeJS.ProcessEnv): string | null;
  preflight?(env: NodeJS.ProcessEnv): string | null;
  openSplit(request: SplitRequest): Promise<string>;
  isAlive(pane: string): Promise<boolean>;
  focus(pane: string): Promise<void>;
  sendText(pane: string, text: string): Promise<Delivery>;
}

export type AdapterFactory = (exec: Exec, wait?: Wait) => PaneAdapter;

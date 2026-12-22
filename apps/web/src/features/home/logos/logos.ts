export interface LogoFile {
  src: string;
  width: number;
  height: number;
}

export interface LogoAsset {
  name: string;
  light: LogoFile;
  dark?: LogoFile;
}

const file = (src: string, width: number, height: number): LogoFile => ({
  src: `/logos/${src}`,
  width,
  height,
});

export const LOGOS = {
  rex: { name: "Rex", light: file("rex.png", 512, 512) },
  tmux: { name: "tmux", light: file("tmux.svg", 160, 160) },
  ghostty: { name: "Ghostty", light: file("ghostty.svg", 27, 32) },
  wezterm: { name: "WezTerm", light: file("wezterm.svg", 256, 256) },
  kitty: { name: "Kitty", light: file("kitty.svg", 256, 256) },
  zellij: { name: "Zellij", light: file("zellij.svg", 2307, 2664) },
  claudeCode: {
    name: "Claude Code",
    light: file("claude-code-lockup-on-light.svg", 14552, 2000),
    dark: file("claude-code-lockup-on-dark.svg", 8192, 2000),
  },
  claudeSpark: { name: "Claude Code", light: file("claude-spark.svg", 94, 94) },
  pi: { name: "Pi", light: file("pi.svg", 560, 560) },
  openCode: {
    name: "OpenCode",
    light: file("opencode-light.svg", 512, 512),
    dark: file("opencode.svg", 512, 512),
  },
} as const satisfies Record<string, LogoAsset>;

export type LogoKey = keyof typeof LOGOS;

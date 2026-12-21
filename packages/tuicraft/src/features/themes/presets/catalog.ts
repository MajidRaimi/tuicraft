import type { ThemeDefinition } from "../types.ts";
import { catppuccin } from "./catppuccin.ts";
import { fuse } from "./fuse.ts";
import { gruvbox } from "./gruvbox.ts";
import { neutral } from "./neutral.ts";
import { tokyoNight } from "./tokyo-night.ts";
import { wavez } from "./wavez.ts";

export const defaultTheme = neutral;

export const presets: readonly ThemeDefinition[] = [neutral, wavez, fuse, catppuccin, tokyoNight, gruvbox];

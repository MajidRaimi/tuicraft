import Link from "next/link";
import { loadCatalog, type ThemeTokens } from "@/shared/content/catalog";
import { SidecarWindow } from "@/shared/terminal/components/terminal-window";
import { loadFrameSet } from "@/shared/terminal/frames";
import type { ColorMode } from "@/shared/terminal/types";
import { Section } from "@/shared/ui/section";
import { type Swatch, type ThemeOption, ThemePicker } from "./theme-picker";

const SWATCH_KEYS: { key: keyof ThemeTokens; label: string }[] = [
  { key: "background", label: "base" },
  { key: "text", label: "text" },
  { key: "accent", label: "accent" },
  { key: "success", label: "success" },
  { key: "warning", label: "warning" },
  { key: "danger", label: "danger" },
];

function swatches(tokens: ThemeTokens): Swatch[] {
  return SWATCH_KEYS.map(({ key, label }) => ({ label, color: tokens[key] }));
}

function panel(themeId: string, mode: ColorMode, name: string) {
  const set = loadFrameSet(`theme-${themeId}-${mode}`);
  return (
    <SidecarWindow set={set} frame={0} label={`plan.yaml rendered with the ${name} theme in ${mode} mode`} />
  );
}

export function ThemesShowcase() {
  const options: ThemeOption[] = loadCatalog().themes.map((theme) => ({
    id: theme.id,
    name: theme.name,
    description: theme.description,
    swatches: { dark: swatches(theme.dark), light: swatches(theme.light) },
    panels: { dark: panel(theme.id, "dark", theme.name), light: panel(theme.id, "light", theme.name) },
  }));
  return (
    <Section
      id="themes"
      title="Six themes, each with a light and a dark variant"
      intro={
        <>
          The sidecar asks the terminal for its color scheme, then reads the background color, then COLORFGBG,
          and switches live when you flip modes. Pick a theme per app with{" "}
          <code className="text-ink">theme:</code>. Below is the plan example in each one.{" "}
          <Link
            href="/docs/themes/"
            className="text-ink underline decoration-spark decoration-[1.5px] underline-offset-4"
          >
            How themes work
          </Link>
          .
        </>
      }
      className="py-20"
    >
      <ThemePicker themes={options} />
    </Section>
  );
}

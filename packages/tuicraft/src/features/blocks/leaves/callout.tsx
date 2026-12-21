import type { ThemeTokens } from "../../themes/types.ts";
import type { LeafBlock } from "../types.ts";

const ICONS = { neutral: "•", info: "ℹ", success: "✓", warning: "!", danger: "✕", accent: "◆" } as const;

function toneColor(tokens: ThemeTokens, tone: keyof typeof ICONS): string {
  if (tone === "neutral") return tokens.textMuted;
  if (tone === "accent") return tokens.accent;
  return tokens[tone];
}

export const Callout: LeafBlock<"callout"> = ({ props, context }) => {
  const tone = props.tone ?? "info";
  const color = toneColor(context.theme.tokens, tone);
  return (
    <box border={["left"]} borderColor={color} paddingLeft={1} flexDirection="column">
      {props.title ? (
        <text fg={color}>
          <strong>{`${ICONS[tone]} ${props.title}`}</strong>
        </text>
      ) : null}
      <text fg={context.theme.tokens.text}>{props.title ? props.text : `${ICONS[tone]} ${props.text}`}</text>
    </box>
  );
};

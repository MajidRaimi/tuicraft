import type { ThemeTokens } from "../themes/types.ts";
import type { TrustItem } from "../trust/fingerprint.ts";

export function TrustScreen({
  title,
  items,
  tokens,
}: {
  title: string;
  items: TrustItem[];
  tokens: ThemeTokens;
}) {
  return (
    <box
      border
      borderStyle="rounded"
      borderColor={tokens.warning}
      paddingX={1}
      flexDirection="column"
      gap={1}
    >
      <text fg={tokens.warning}>
        <strong>{`Allow "${title}"?`}</strong>
      </text>
      <text fg={tokens.text}>This app will run the following. Approve once; any change asks again.</text>
      <box flexDirection="column">
        {items.map((item) => (
          <text key={`${item.kind}:${item.value}`}>
            <span fg={tokens.textMuted}>{`${item.kind.padEnd(15)} `}</span>
            <span fg={tokens.textStrong}>{item.value}</span>
          </text>
        ))}
      </box>
      <text>
        <span bg={tokens.accent} fg={tokens.onAccent}>
          {" Y allow and run "}
        </span>
        <span fg={tokens.textMuted}>{"  "}</span>
        <span bg={tokens.raised} fg={tokens.text}>
          {" N close "}
        </span>
      </text>
    </box>
  );
}

import type { ThemeTokens } from "../themes/types.ts";
import type { TrustItem } from "../trust/fingerprint.ts";

interface TrustScreenProps {
  title: string;
  items: TrustItem[];
  armed: boolean;
  tokens: ThemeTokens;
}

function TrustRow({ item, tokens }: { item: TrustItem; tokens: ThemeTokens }) {
  return (
    <text>
      <span fg={tokens.textMuted}>{`${item.kind.padEnd(15)} `}</span>
      <span fg={tokens.textStrong}>{item.value}</span>
      {item.detail ? <span fg={tokens.textMuted}>{` ${item.detail}`}</span> : null}
    </text>
  );
}

function TrustButtons({ armed, tokens }: { armed: boolean; tokens: ThemeTokens }) {
  if (!armed) return <text fg={tokens.textMuted}>Read the list above. Keys unlock in a moment.</text>;
  return (
    <text>
      <span bg={tokens.accent} fg={tokens.onAccent}>
        {" Y allow and run "}
      </span>
      <span fg={tokens.textMuted}>{"  "}</span>
      <span bg={tokens.raised} fg={tokens.text}>
        {" N close "}
      </span>
    </text>
  );
}

export function TrustScreen({ title, items, armed, tokens }: TrustScreenProps) {
  return (
    <box
      border
      borderStyle="rounded"
      borderColor={tokens.warning}
      paddingX={1}
      width="100%"
      flexDirection="column"
      gap={1}
    >
      <text fg={tokens.warning}>
        <strong>{`Allow "${title}"?`}</strong>
      </text>
      <text fg={tokens.text}>This app will run the following. Approve once; any change asks again.</text>
      <box flexDirection="column">
        {items.map((item) => (
          <TrustRow key={`${item.kind}:${item.value}:${item.detail ?? ""}`} item={item} tokens={tokens} />
        ))}
      </box>
      <TrustButtons armed={armed} tokens={tokens} />
    </box>
  );
}

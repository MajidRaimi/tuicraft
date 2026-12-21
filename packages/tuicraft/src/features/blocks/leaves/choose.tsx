import type { ThemeTokens } from "../../themes/types.ts";
import type { LeafBlock } from "../types.ts";
import { OptionLine, type OptionLook, PromptCard, settledLook } from "./prompt-card.tsx";
import {
  agentMessage,
  bindAll,
  cursorKeys,
  type Sent,
  SUBMIT_KEYS,
  toChoiceOptions,
  useBlockKeys,
  useCursor,
  useSendOnce,
} from "./two-way.ts";

function choiceLook(
  index: number,
  cursor: number,
  active: boolean,
  sent: Sent<number> | undefined,
  tokens: ThemeTokens,
): OptionLook {
  if (sent) return settledLook(sent.value === index, tokens);
  if (active && index === cursor) {
    return { marker: "❯ ", markerColor: tokens.accent, labelColor: tokens.accent, strong: true };
  }
  return { marker: "  ", markerColor: tokens.textFaint, labelColor: tokens.text, strong: false };
}

export const Choose: LeafBlock<"choose"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const options = toChoiceOptions(props.options);
  const cursor = useCursor(options.length);
  const { sent, sendOnce } = useSendOnce<number>(context.actions.send);
  const active = context.focused && !sent;
  const option = options[cursor.index];
  const message = option ? agentMessage(props.send, { value: option.value, label: option.label }) : "";
  const choose = () => {
    if (option) sendOnce(cursor.index, message);
  };
  useBlockKeys(active, { ...cursorKeys(cursor), ...bindAll(SUBMIT_KEYS, choose) });
  return (
    <PromptCard
      prompt={props.prompt}
      tokens={tokens}
      active={active}
      sent={sent?.text}
      preview={message}
      hint="↑↓ move · enter choose"
    >
      {options.map((option, index) => (
        <OptionLine
          key={option.value}
          tokens={tokens}
          label={option.label}
          {...choiceLook(index, cursor.index, active, sent, tokens)}
        />
      ))}
    </PromptCard>
  );
};

import { useCallback, useState } from "react";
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

interface Picks {
  picked: ReadonlySet<number>;
  toggle: (index: number) => void;
}

function usePicks(): Picks {
  const [picked, setPicked] = useState<ReadonlySet<number>>(() => new Set());
  const toggle = useCallback(
    (index: number) =>
      setPicked((current) => {
        const next = new Set(current);
        if (!next.delete(index)) next.add(index);
        return next;
      }),
    [],
  );
  return { picked, toggle };
}

interface PickState {
  focused: boolean;
  picked: boolean;
  sent: Sent<readonly number[]> | undefined;
}

function pickLook({ focused, picked, sent }: PickState, tokens: ThemeTokens): OptionLook {
  if (sent) return settledLook(picked, tokens);
  return {
    marker: `${focused ? "❯" : " "} ${picked ? "[x]" : "[ ]"} `,
    markerColor: picked || focused ? tokens.accent : tokens.textFaint,
    labelColor: focused ? tokens.accent : picked ? tokens.textStrong : tokens.text,
    strong: focused || picked,
  };
}

export const MultiSelect: LeafBlock<"multiselect"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const options = toChoiceOptions(props.options);
  const cursor = useCursor(options.length);
  const { picked, toggle } = usePicks();
  const { sent, sendOnce } = useSendOnce<readonly number[]>(context.actions.send);
  const active = context.focused && !sent;
  const chosen = options.flatMap((option, index) => (picked.has(index) ? [{ option, index }] : []));
  const message = chosen.length
    ? agentMessage(props.send, {
        values: chosen.map(({ option }) => option.value).join(", "),
        labels: chosen.map(({ option }) => option.label).join(", "),
      })
    : "";
  const submit = () => {
    if (chosen.length)
      sendOnce(
        chosen.map(({ index }) => index),
        message,
      );
  };
  useBlockKeys(active, {
    ...cursorKeys(cursor),
    space: () => toggle(cursor.index),
    ...bindAll(SUBMIT_KEYS, submit),
  });
  return (
    <PromptCard
      prompt={props.prompt}
      tokens={tokens}
      active={active}
      sent={sent?.text}
      preview={message}
      hint="↑↓ move · space toggle · enter send"
    >
      {options.map((option, index) => (
        <OptionLine
          key={option.value}
          tokens={tokens}
          label={option.label}
          {...pickLook(
            { focused: active && index === cursor.index, picked: picked.has(index), sent },
            tokens,
          )}
        />
      ))}
    </PromptCard>
  );
};

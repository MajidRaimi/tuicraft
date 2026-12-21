import { fill } from "../resolve.ts";
import type { LeafBlock } from "../types.ts";
import { PromptCard } from "./prompt-card.tsx";
import { useSendOnce } from "./two-way.ts";

export const Input: LeafBlock<"input"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const { sent, sendOnce } = useSendOnce<string>(context.actions.send);
  const active = context.focused && !sent;
  const submit = (value: string) => {
    const text = value.trim();
    if (text) sendOnce(text, fill(props.send, { text }));
  };
  return (
    <PromptCard prompt={props.prompt} tokens={tokens} active={active} sent={sent?.text} hint="enter send">
      {sent ? null : (
        <input
          focused={active}
          placeholder={props.placeholder ?? "Type here"}
          onSubmit={submit}
          textColor={tokens.text}
          focusedTextColor={tokens.textStrong}
          backgroundColor={tokens.surface}
          focusedBackgroundColor={tokens.raised}
          placeholderColor={tokens.textFaint}
          cursorColor={tokens.accent}
        />
      )}
    </PromptCard>
  );
};

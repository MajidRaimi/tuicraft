import { useState } from "react";
import type { LeafBlock } from "../types.ts";
import { PromptCard } from "./prompt-card.tsx";
import { agentMessage, useSendOnce } from "./two-way.ts";

function useDraftMessage(template: string) {
  const [draft, setDraft] = useState("");
  const text = draft.trim();
  return { message: text ? agentMessage(template, { text }) : "", setDraft };
}

export const Input: LeafBlock<"input"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const { sent, sendOnce } = useSendOnce<string>(context.actions.send);
  const draft = useDraftMessage(props.send);
  const active = context.focused && !sent;
  const submit = (value: string) => {
    const text = value.trim();
    if (text) sendOnce(text, agentMessage(props.send, { text }));
  };
  return (
    <PromptCard
      prompt={props.prompt}
      tokens={tokens}
      active={active}
      sent={sent?.text}
      preview={draft.message}
      hint="enter send"
    >
      {sent ? null : (
        <input
          focused={active}
          placeholder={props.placeholder ?? "Type here"}
          onInput={draft.setDraft}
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

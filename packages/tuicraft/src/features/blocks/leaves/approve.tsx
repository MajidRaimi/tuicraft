import type { ThemeTokens } from "../../themes/types.ts";
import type { LeafBlock } from "../types.ts";
import { PromptCard } from "./prompt-card.tsx";
import { bindAll, type Sent, SUBMIT_KEYS, useBlockKeys, useCursor, useSendOnce } from "./two-way.ts";

type Answer = "yes" | "no";

interface ButtonProps {
  label: string;
  hotkey: string;
  lit: boolean;
  tokens: ThemeTokens;
}

function Button({ label, hotkey, lit, tokens }: ButtonProps) {
  return (
    <text bg={lit ? tokens.accent : tokens.raised} fg={lit ? tokens.onAccent : tokens.text}>
      {" "}
      <strong>{hotkey}</strong>
      {` ${label} `}
    </text>
  );
}

const isLit = (answer: Answer, current: Answer, active: boolean, sent: Sent<Answer> | undefined): boolean =>
  sent ? sent.value === answer : active && current === answer;

export const Approve: LeafBlock<"approve"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const answers: Answer[] = props.reject ? ["yes", "no"] : ["yes"];
  const cursor = useCursor(answers.length);
  const { sent, sendOnce } = useSendOnce<Answer>(context.actions.send);
  const active = context.focused && !sent;
  const current = answers[cursor.index] ?? "yes";
  const answer = (value: Answer) => {
    const text = value === "yes" ? props.send : props.reject;
    if (text) sendOnce(value, text);
  };
  useBlockKeys(active, {
    y: () => answer("yes"),
    n: () => answer("no"),
    left: () => cursor.move(-1),
    right: () => cursor.move(1),
    ...bindAll(SUBMIT_KEYS, () => answer(current)),
  });
  const hint = props.reject ? "y approve · n reject · ←→ enter" : "y or enter to approve";
  return (
    <PromptCard prompt={props.prompt} tokens={tokens} active={active} sent={sent?.text} hint={hint}>
      <box flexDirection="row" gap={1}>
        <Button
          label={props.approveLabel ?? "Approve"}
          hotkey="Y"
          lit={isLit("yes", current, active, sent)}
          tokens={tokens}
        />
        {props.reject ? (
          <Button
            label={props.rejectLabel ?? "Reject"}
            hotkey="N"
            lit={isLit("no", current, active, sent)}
            tokens={tokens}
          />
        ) : null}
      </box>
    </PromptCard>
  );
};

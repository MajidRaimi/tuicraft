import { useKeyboard } from "@opentui/react";
import { useState } from "react";
import type { LeafBlock } from "../types.ts";

export const Approve: LeafBlock<"approve"> = ({ props, context }) => {
  const { tokens } = context.theme;
  const [choice, setChoice] = useState<"yes" | "no" | null>(null);
  const [cursor, setCursor] = useState<"yes" | "no">("yes");
  const answer = (value: "yes" | "no") => {
    setChoice(value);
    const text = value === "yes" ? props.send : props.reject;
    if (text) context.actions.send(text);
  };
  useKeyboard((key) => {
    if (!context.focused || choice) return;
    if (key.name === "y") answer("yes");
    else if (key.name === "n" && props.reject) answer("no");
    else if (key.name === "left" || key.name === "right") setCursor((c) => (c === "yes" ? "no" : "yes"));
    else if (key.name === "return") answer(cursor);
  });
  const button = (value: "yes" | "no", label: string) => {
    const lit = choice ? choice === value : context.focused && cursor === value;
    return (
      <text bg={lit ? tokens.accent : tokens.raised} fg={lit ? tokens.onAccent : tokens.text}>
        {` ${label} `}
      </text>
    );
  };
  return (
    <box
      flexDirection="column"
      border
      borderStyle="rounded"
      borderColor={context.focused && !choice ? tokens.accent : tokens.border}
      paddingX={1}
    >
      <text fg={tokens.textStrong}>
        <strong>{props.prompt}</strong>
      </text>
      <box flexDirection="row" gap={1}>
        {button("yes", `Y ${props.approveLabel ?? "Approve"}`)}
        {props.reject ? button("no", `N ${props.rejectLabel ?? "Reject"}`) : null}
        {choice ? (
          <text fg={tokens.success}>{`sent: ${choice === "yes" ? props.send : props.reject}`}</text>
        ) : null}
      </box>
    </box>
  );
};

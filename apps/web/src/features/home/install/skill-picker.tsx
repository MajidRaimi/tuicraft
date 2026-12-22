"use client";

import { IconTerminal2 } from "@tabler/icons-react";
import { useId } from "react";
import { useTabs } from "@/shared/hooks/use-tabs";
import { Logo } from "../logos/logo";
import { CommandStack } from "./command-stack";
import { SKILL_OPTIONS, type SkillOption } from "./install-options";

function OptionMark({ option }: { option: SkillOption }) {
  return (
    <span className="pick-logo" aria-hidden="true">
      {option.logo ? <Logo id={option.logo} decorative /> : <IconTerminal2 size={15} stroke={1.75} />}
    </span>
  );
}

export function SkillPicker() {
  const base = useId();
  const { selected, select, register, onKeyDown } = useTabs(SKILL_OPTIONS.length);
  const option = SKILL_OPTIONS[selected] ?? SKILL_OPTIONS[0];
  if (!option) return null;
  const tabId = (choice: SkillOption) => `${base}-tab-${choice.id}`;
  const panelId = `${base}-panel`;

  return (
    <div className="pick">
      <div className="pick-tabs" role="tablist" aria-label="Your agent">
        {SKILL_OPTIONS.map((choice, index) => (
          <button
            key={choice.id}
            ref={register(index)}
            role="tab"
            type="button"
            id={tabId(choice)}
            aria-controls={panelId}
            aria-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={onKeyDown}
          >
            <OptionMark option={choice} />
            <span>{choice.label}</span>
          </button>
        ))}
      </div>
      <div className="pick-panel" id={panelId} role="tabpanel" aria-labelledby={tabId(option)}>
        <p className="pick-title">{option.title}</p>
        <CommandStack commands={option.commands} label={option.commandLabel} />
        <p className="pick-note">{option.note}</p>
      </div>
    </div>
  );
}

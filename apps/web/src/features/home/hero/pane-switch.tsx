import type { Pane } from "./use-pane-choice";

interface PaneSwitchProps {
  agentLabel: string;
  shown: Pane;
  onChoose: (pane: Pane) => void;
}

export function PaneSwitch({ agentLabel, shown, onChoose }: PaneSwitchProps) {
  return (
    <fieldset className="pane-switch">
      <legend className="sr-only">Choose a pane</legend>
      <button type="button" aria-pressed={shown === "agent"} onClick={() => onChoose("agent")}>
        {agentLabel}
      </button>
      <button type="button" aria-pressed={shown === "side"} onClick={() => onChoose("side")}>
        tuicraft
      </button>
    </fieldset>
  );
}

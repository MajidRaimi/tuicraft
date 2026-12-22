import type { Pane } from "./use-pane-choice";

interface PaneSwitchProps {
  shown: Pane;
  onChoose: (pane: Pane) => void;
}

export function PaneSwitch({ shown, onChoose }: PaneSwitchProps) {
  return (
    <fieldset className="pane-switch">
      <legend className="sr-only">Choose a pane</legend>
      <button type="button" aria-pressed={shown === "agent"} onClick={() => onChoose("agent")}>
        Agent pane
      </button>
      <button type="button" aria-pressed={shown === "side"} onClick={() => onChoose("side")}>
        Sidecar
      </button>
    </fieldset>
  );
}

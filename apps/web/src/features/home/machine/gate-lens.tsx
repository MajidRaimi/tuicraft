"use client";

import { useRef } from "react";
import { useSvgMarkup } from "@/shared/hooks/use-svg-markup";
import { RawHtml } from "@/shared/ui/raw-html";
import { useGateToggle } from "./use-gate-toggle";

const GATE_ART_URL = "/art/gate-lens.svg";

export function GateLens() {
  const stage = useRef<HTMLDivElement>(null);
  const markup = useSvgMarkup(GATE_ART_URL);
  const { open, toggle } = useGateToggle(stage, markup !== null);
  return (
    <figure className="plate plate-detail iso" id="gate-detail">
      <div className="plate-corners" aria-hidden="true">
        <span className="pc pc-fig">Fig 2, detail</span>
        <span className="pc pc-title">Trust gate</span>
      </div>
      <div ref={stage} className="gate-stage">
        <div
          className="gate-art"
          role="img"
          aria-label="Close-up of the trust gate: a sliding plate blocks the conduit to the sidecar until Y is pressed."
        >
          {markup ? <RawHtml html={markup} /> : null}
        </div>
      </div>
      <div className="plate-foot">
        <button className="press" type="button" aria-pressed={open} onClick={toggle}>
          <kbd>Y</kbd>
          <span>allow and run</span>
        </button>
        <p className="readout" aria-live="polite">
          <span className="ro-key">gate</span>
          <span className="ro-val">{open ? "open: sources start" : "shut: waiting for approval"}</span>
        </p>
      </div>
    </figure>
  );
}

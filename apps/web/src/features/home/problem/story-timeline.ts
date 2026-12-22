import type { gsap } from "gsap";
import { offsetWithin, pinnedRange } from "@/shared/motion/sticky-offset";

type Gsap = typeof gsap;

interface StoryParts {
  figure: HTMLElement;
  column: HTMLElement;
  track: HTMLElement;
  hots: HTMLElement[];
  slots: HTMLElement[];
}

interface Flight {
  slot: HTMLElement;
  hot: HTMLElement;
  at: number;
}

const COLUMN_REST = 0.68;
const PICKUP_LINE = 0.46;
const STORY_SCRUB = 0.9;
const SCROLL_BEATS = 2;
const FIRST_PICKUP = 0.25;
const PICKUP_GAP = 0.38;
const FLIGHT_BEATS = 0.85;
const DIM_HOT = 0.2;
const DIM_COLUMN = 0.42;
const END_HOLD = 0.55;

function storyParts(root: HTMLElement): StoryParts | null {
  const column = root.querySelector<HTMLElement>("[data-story-column]");
  const track = root.querySelector<HTMLElement>("[data-story-track]");
  const figure = column?.closest<HTMLElement>("figure");
  const hots = Array.from(root.querySelectorAll<HTMLElement>("[data-story-hot]"));
  const slots = Array.from(root.querySelectorAll<HTMLElement>("[data-story-slot]"));
  if (!column || !track || !figure || hots.length === 0 || hots.length !== slots.length) return null;
  return { figure, column, track, hots, slots };
}

function pickupTimes(parts: StoryParts, travel: number): number[] {
  const line = parts.column.offsetHeight * PICKUP_LINE;
  return parts.hots.reduce<number[]>((times, hot) => {
    const top = offsetWithin(hot, parts.column).y;
    const crossing = travel === 0 ? SCROLL_BEATS : (SCROLL_BEATS * (line - top)) / travel;
    const earliest = (times.at(-1) ?? FIRST_PICKUP - PICKUP_GAP) + PICKUP_GAP;
    times.push(Math.min(Math.max(crossing, earliest), SCROLL_BEATS));
    return times;
  }, []);
}

function flightsOf(parts: StoryParts, travel: number): Flight[] {
  const times = pickupTimes(parts, travel);
  return parts.slots.flatMap((slot, index) => {
    const hot = parts.hots[index];
    const at = times[index];
    return hot && at !== undefined ? [{ slot, hot, at }] : [];
  });
}

export function playStory(motion: Gsap, root: HTMLElement, stage: HTMLElement): void {
  const parts = storyParts(root);
  if (!parts) return;
  const { figure, column, track } = parts;
  const travel = column.offsetHeight * COLUMN_REST - track.offsetHeight;
  const flights = flightsOf(parts, travel);
  const origin = ({ slot, hot, at }: Flight) => {
    const from = offsetWithin(hot, figure);
    const to = offsetWithin(slot, figure);
    return { x: from.x - to.x, y: from.y + (travel * at) / SCROLL_BEATS - to.y };
  };

  const timeline = motion.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: root, ...pinnedRange(stage), scrub: STORY_SCRUB, invalidateOnRefresh: true },
  });
  timeline.fromTo(track, { y: 0 }, { y: travel, duration: SCROLL_BEATS }, 0);
  for (const flight of flights) {
    timeline.fromTo(
      flight.slot,
      { opacity: 0, x: () => origin(flight).x, y: () => origin(flight).y, scale: 0.96 },
      { opacity: 1, x: 0, y: 0, scale: 1, duration: FLIGHT_BEATS, ease: "power3.inOut" },
      flight.at,
    );
    timeline.fromTo(flight.hot, { opacity: 1 }, { opacity: DIM_HOT, duration: 0.3 }, flight.at + 0.1);
  }
  timeline.fromTo(column, { opacity: 1 }, { opacity: DIM_COLUMN, duration: 0.6 }, SCROLL_BEATS);
  timeline.to({}, { duration: END_HOLD });
}

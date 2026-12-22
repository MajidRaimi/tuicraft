import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

export interface MotionRuntime {
  gsap: typeof gsap;
  ScrollTrigger: typeof ScrollTrigger;
  SplitText: typeof SplitText;
  scrollTo: (top: number) => void;
  destroy: () => void;
}

const LENIS_LERP = 0.085;
const LENIS_WHEEL = 0.9;
const DEFAULT_LAG_THRESHOLD = 500;
const DEFAULT_LAG_ADJUSTED = 33;

export function startMotion(): MotionRuntime {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const lenis = new Lenis({
    autoRaf: false,
    lerp: LENIS_LERP,
    wheelMultiplier: LENIS_WHEEL,
    anchors: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
  });
  const drive = (seconds: number) => lenis.raf(seconds * 1000);
  const refresh = () => ScrollTrigger.refresh();
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(drive);
  gsap.ticker.lagSmoothing(0);
  void document.fonts.ready.then(refresh);
  window.addEventListener("load", refresh);

  return {
    gsap,
    ScrollTrigger,
    SplitText,
    scrollTo: (top) => lenis.scrollTo(top),
    destroy: () => {
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(drive);
      gsap.ticker.lagSmoothing(DEFAULT_LAG_THRESHOLD, DEFAULT_LAG_ADJUSTED);
      lenis.destroy();
    },
  };
}

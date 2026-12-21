import { IconArrowDown, IconBook2 } from "@tabler/icons-react";
import Link from "next/link";
import { FramePlayer, type PlayerFrame } from "@/shared/terminal/components/frame-player";
import { SidecarWindow, SplitWindow } from "@/shared/terminal/components/terminal-window";
import { loadFrameSet } from "@/shared/terminal/frames";

const LABEL = "Recording of tuicraft opening a live plan next to an agent pane";

function heroFrames(): PlayerFrame[] {
  const wideDark = loadFrameSet("hero-dark");
  const wideLight = loadFrameSet("hero-light");
  const narrowDark = loadFrameSet("hero-narrow-dark");
  const narrowLight = loadFrameSet("hero-narrow-light");
  return wideDark.frames.map((frame, index) => ({
    id: `hero-${index}`,
    caption: frame.caption,
    hold: frame.hold,
    node: (
      <>
        <div className="hidden md:block">
          <div className="when-dark">
            <SplitWindow set={wideDark} frame={index} label={frame.caption} />
          </div>
          <div className="when-light">
            <SplitWindow set={wideLight} frame={index} label={frame.caption} />
          </div>
        </div>
        <div className="md:hidden">
          <div className="when-dark">
            <SidecarWindow set={narrowDark} frame={index} label={frame.caption} />
          </div>
          <div className="when-light">
            <SidecarWindow set={narrowLight} frame={index} label={frame.caption} />
          </div>
        </div>
      </>
    ),
  }));
}

export function Hero() {
  return (
    <section className="mx-auto max-w-[84rem] px-5 pt-12 pb-20 sm:px-8 md:pt-20">
      <div className="max-w-[60rem]">
        <h1 className="text-[clamp(2rem,1.2rem+2.9vw,3.35rem)] leading-[1.04] font-bold tracking-[-0.05em] text-balance">
          Live terminal apps that open next to your agent
          <span
            aria-hidden
            className="ml-[0.15em] inline-block h-[0.78em] w-[0.5em] translate-y-[0.06em] bg-spark"
          />
        </h1>
        <p className="mt-6 max-w-[56ch] text-[1.0625rem] leading-relaxed text-soft">
          Your agent writes a YAML app bound to commands, files and logs. tuicraft runs it in a pane beside
          the session.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#install"
            className="inline-flex h-11 items-center gap-2 rounded-md bg-spark px-5 text-sm font-bold text-on-spark transition-transform active:translate-y-px"
          >
            <IconArrowDown size={16} stroke={2.25} aria-hidden />
            Install
          </a>
          <Link
            href="/docs/getting-started/"
            className="inline-flex h-11 items-center gap-2 rounded-md border border-line px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
          >
            <IconBook2 size={16} stroke={1.75} aria-hidden />
            Read the docs
          </Link>
        </div>
      </div>
      <div className="mt-14">
        <FramePlayer frames={heroFrames()} label={LABEL} />
      </div>
    </section>
  );
}

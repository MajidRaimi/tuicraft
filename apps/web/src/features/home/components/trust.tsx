import { IconFingerprint, IconListDetails, IconLock, IconNotes } from "@tabler/icons-react";
import Link from "next/link";
import { ModeWindow } from "@/shared/terminal/components/mode-window";
import { loadModePair } from "@/shared/terminal/frames";

const FACTS = [
  {
    Icon: IconListDetails,
    text: "Before anything runs, the sidecar lists every command, stream, URL, custom block and text the app can send to the agent.",
  },
  {
    Icon: IconFingerprint,
    text: "Your approval is stored as a SHA-256 fingerprint of that list. Change one character of a command and it asks again. Layout, titles and pushed data can change freely.",
  },
  {
    Icon: IconLock,
    text: "tuicraft makes no network calls of its own. Sockets are local and readable only by your user.",
  },
  {
    Icon: IconNotes,
    text: "Every answer sent to the agent is logged with its delivery result in ~/.local/state/tuicraft/actions.jsonl.",
  },
] as const;

export function Trust() {
  const frames = loadModePair("hero-narrow");
  return (
    <section id="trust" aria-labelledby="trust-title" className="border-y border-line bg-surface">
      <div className="mx-auto grid max-w-[84rem] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16">
        <div className="min-w-0 lg:order-2">
          <ModeWindow
            pair={frames}
            frame={0}
            label="The trust screen listing the plan app's command and send texts"
          />
        </div>
        <div className="lg:order-1">
          <h2
            id="trust-title"
            className="max-w-[22ch] text-[clamp(1.5rem,1.1rem+1.4vw,2.25rem)] leading-[1.12] font-bold tracking-[-0.035em] text-balance"
          >
            Nothing runs until you have seen exactly what will run
          </h2>
          <ul className="mt-8 space-y-5">
            {FACTS.map(({ Icon, text }) => (
              <li key={text} className="grid grid-cols-[1.75rem_1fr] gap-3">
                <Icon size={20} stroke={1.75} className="mt-0.5 text-spark-text" aria-hidden />
                <p className="text-sm leading-relaxed text-soft">{text}</p>
              </li>
            ))}
          </ul>
          <Link
            href="/docs/trust-and-security/"
            className="mt-8 inline-block text-sm font-medium text-ink underline decoration-spark decoration-[1.5px] underline-offset-4"
          >
            Trust and security in detail
          </Link>
        </div>
      </div>
    </section>
  );
}

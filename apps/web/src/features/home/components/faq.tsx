import { IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import { JsonLd } from "@/shared/seo/json-ld";
import { Section } from "@/shared/ui/section";
import { FAQ } from "../faq";

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((entry) => ({
    "@type": "Question",
    name: entry.question,
    acceptedAnswer: { "@type": "Answer", text: entry.answer },
  })),
};

export function Faq() {
  return (
    <Section id="faq" title="Questions" className="pt-20 pb-24">
      <JsonLd data={FAQ_SCHEMA} />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((entry) => (
            <details key={entry.question} className="group">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-4 font-bold [&::-webkit-details-marker]:hidden">
                {entry.question}
                <IconPlus
                  size={18}
                  stroke={1.75}
                  className="mt-0.5 shrink-0 text-muted transition-transform group-open:rotate-45"
                  aria-hidden
                />
              </summary>
              <p className="max-w-[68ch] pb-5 text-sm leading-relaxed text-soft">{entry.answer}</p>
            </details>
          ))}
        </div>
        <p className="text-sm leading-relaxed text-soft">
          More answers about pushes that do not land, delivery confirmation and closing the sidecar are in the{" "}
          <Link
            href="/docs/faq/"
            className="font-medium text-ink underline decoration-spark decoration-[1.5px] underline-offset-4"
          >
            full FAQ
          </Link>
          .
        </p>
      </div>
    </Section>
  );
}

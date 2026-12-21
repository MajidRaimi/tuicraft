import Image from "next/image";
import Link from "next/link";
import { REPO_URL } from "../site";

const FOOTER_LINKS = [
  { href: "/docs/getting-started/", label: "Getting started" },
  { href: "/docs/spec-reference/", label: "Spec reference" },
  { href: "/examples/", label: "Examples" },
  { href: "/docs/trust-and-security/", label: "Trust and security" },
] as const;

const REPO_LINKS = [
  { href: REPO_URL, label: "Source on GitHub" },
  { href: `${REPO_URL}/issues`, label: "Issues" },
  { href: `${REPO_URL}/blob/main/LICENSE`, label: "MIT license" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[84rem] gap-10 px-5 py-12 text-sm sm:px-8 md:grid-cols-[1fr_auto_auto] md:gap-16">
        <div className="max-w-sm">
          <Image
            src="/brand/wordmark-light.svg"
            alt="tuicraft"
            width={112}
            height={20}
            className="when-light h-5 w-auto"
          />
          <Image
            src="/brand/wordmark-dark.svg"
            alt="tuicraft"
            width={112}
            height={20}
            className="when-dark h-5 w-auto"
          />
          <p className="mt-4 leading-relaxed text-muted">
            Live terminal apps next to your agent session. Open source under the MIT license.
          </p>
        </div>
        <FooterColumn title="Docs" links={FOOTER_LINKS} />
        <FooterColumn title="Project" links={REPO_LINKS} />
      </div>
    </footer>
  );
}

interface FooterColumnProps {
  title: string;
  links: readonly { href: string; label: string }[];
}

function FooterColumn({ title, links }: FooterColumnProps) {
  return (
    <div>
      <h2 className="font-bold text-ink">{title}</h2>
      <ul className="mt-3 space-y-2">
        {links.map((link) => (
          <li key={link.href}>
            {link.href.startsWith("http") ? (
              <a href={link.href} className="text-muted transition-colors hover:text-ink">
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="text-muted transition-colors hover:text-ink">
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

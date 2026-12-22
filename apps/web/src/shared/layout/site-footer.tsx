import Image from "next/image";
import Link from "next/link";
import { REPO_URL, repoFileUrl, SECURITY_POLICY_URL, SITE_TAGLINE } from "../site";

interface FooterLink {
  href: string;
  label: string;
}

const PRODUCT_LINKS: readonly FooterLink[] = [
  { href: "/docs/getting-started/", label: "Docs" },
  { href: "/examples/", label: "Examples" },
  { href: "/#install", label: "Install" },
  { href: "/docs/trust-and-security/", label: "Security" },
];

const PROJECT_LINKS: readonly FooterLink[] = [
  { href: REPO_URL, label: "GitHub" },
  { href: repoFileUrl("LICENSE"), label: "License (MIT)" },
  { href: SECURITY_POLICY_URL, label: "Report a vulnerability" },
  { href: "/llms.txt", label: "llms.txt" },
];

const FILE_EXTENSION = /\.\w+$/;

function isPageRoute(href: string): boolean {
  return href.startsWith("/") && !FILE_EXTENSION.test(href);
}

const TRADEMARK_NOTICE =
  "MIT licensed. Rendered in the terminal with OpenTUI. Product names and logos are trademarks of their respective owners. tuicraft is an independent open-source project and is not affiliated with, sponsored by, or endorsed by them.";

const LOGO_CREDITS =
  "tmux logo Copyright (c) 2015 Jason Long (ISC licence). kitty logo by Kovid Goyal (GPL-3.0).";

function FooterColumn({ title, links }: { title: string; links: readonly FooterLink[] }) {
  return (
    <nav className="foot-col" aria-label={title}>
      <p>{title}</p>
      {links.map((link) =>
        isPageRoute(link.href) ? (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ) : (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ),
      )}
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div className="foot-brand">
          <Image
            src="/brand/wordmark-light.svg"
            alt="tuicraft"
            width={112}
            height={20}
            className="when-light"
          />
          <Image
            src="/brand/wordmark-dark.svg"
            alt="tuicraft"
            width={112}
            height={20}
            className="when-dark"
          />
          <p>{SITE_TAGLINE}</p>
        </div>
        <FooterColumn title="Product" links={PRODUCT_LINKS} />
        <FooterColumn title="Project" links={PROJECT_LINKS} />
      </div>
      <div className="wrap">
        <div className="foot-legal">
          <p>{TRADEMARK_NOTICE}</p>
          <p>{LOGO_CREDITS}</p>
          <p>© 2026 Majid Al-Raimi</p>
        </div>
      </div>
    </footer>
  );
}

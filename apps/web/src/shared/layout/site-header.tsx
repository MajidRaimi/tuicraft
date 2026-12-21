import { IconBrandGithub } from "@tabler/icons-react";
import Link from "next/link";
import { NAV_LINKS, REPO_URL } from "../site";
import { BrandLockup } from "../ui/brand-lockup";
import { ThemeToggle } from "../ui/theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[84rem] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="tuicraft home" className="shrink-0">
          <BrandLockup height={24} />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-soft transition-colors hover:bg-surface hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
          <a
            href={REPO_URL}
            className="hidden items-center gap-2 rounded-md px-3 py-2 text-soft transition-colors hover:bg-surface hover:text-ink sm:inline-flex"
          >
            <IconBrandGithub size={18} stroke={1.75} aria-hidden />
            GitHub
          </a>
          <a
            href={REPO_URL}
            aria-label="tuicraft on GitHub"
            className="inline-flex size-9 items-center justify-center rounded-md text-soft hover:bg-surface hover:text-ink sm:hidden"
          >
            <IconBrandGithub size={18} stroke={1.75} aria-hidden />
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

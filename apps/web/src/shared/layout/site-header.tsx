import Link from "next/link";
import { NAV_LINKS, REPO_URL } from "../site";
import { BrandLockup } from "../ui/brand-lockup";
import { ThemeToggle } from "../ui/theme-toggle";

export function SiteHeader() {
  return (
    <header className="site-top">
      <div className="site-top-in">
        <Link href="/" prefetch={false} aria-label="tuicraft home" className="site-brand">
          <BrandLockup height={26} />
        </Link>
        <nav className="site-nav" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          <a href={REPO_URL} className="site-nav-github">
            GitHub
          </a>
        </nav>
        <div className="site-top-actions">
          <ThemeToggle />
          <Link className="btn btn-small" href="/#install" prefetch={false}>
            Install
          </Link>
        </div>
      </div>
    </header>
  );
}

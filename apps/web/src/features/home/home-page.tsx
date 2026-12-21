import { JsonLd } from "@/shared/seo/json-ld";
import { REPO_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/shared/site";
import { BlocksOverview } from "./components/blocks-overview";
import { Faq } from "./components/faq";
import { Hero } from "./components/hero";
import { HowItWorks } from "./components/how-it-works";
import { Install } from "./components/install";
import { Terminals } from "./components/terminals";
import { ThemesShowcase } from "./components/themes-showcase";
import { Trust } from "./components/trust";
import { UseCases } from "./components/use-cases";

const SOFTWARE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Linux, macOS",
  license: "https://opensource.org/licenses/MIT",
  codeRepository: REPO_URL,
  softwareRequirements: "Bun 1.3 or newer; Rex or tmux",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export function HomePage() {
  return (
    <>
      <JsonLd data={SOFTWARE_SCHEMA} />
      <Hero />
      <HowItWorks />
      <UseCases />
      <BlocksOverview />
      <Trust />
      <ThemesShowcase />
      <Terminals />
      <Install />
      <Faq />
    </>
  );
}

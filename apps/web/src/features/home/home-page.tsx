import "./styles/home.css";
import "./styles/machine.css";
import { JsonLd } from "@/shared/seo/json-ld";
import { REPO_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/shared/site";
import { FinalCall } from "./final/final-call";
import { Hero } from "./hero/hero";
import { HowItWorks } from "./how/how-it-works";
import { Install } from "./install/install";
import { Moment } from "./moment/moment";
import { Problem } from "./problem/problem";
import { Scenes } from "./scenes/scenes";
import { Trust } from "./trust/trust";
import { WorksWith } from "./works/works-with";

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
      <Problem />
      <Moment />
      <HowItWorks />
      <Trust />
      <Scenes />
      <WorksWith />
      <Install />
      <FinalCall />
    </>
  );
}

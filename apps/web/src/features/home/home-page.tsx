import "./styles/home.css";
import "./styles/machine.css";
import "./styles/film.css";
import { JsonLd } from "@/shared/seo/json-ld";
import { absoluteUrl, ogImageNode, reference, SCHEMA_CONTEXT, SCHEMA_ID } from "@/shared/seo/schema";
import {
  CLI_VERSION,
  LICENSE_URL,
  NPM_URL,
  REPO_URL,
  SITE_DESCRIPTION,
  SITE_LANGUAGE,
  SITE_NAME,
  SKILLS_PAGE_URL,
} from "@/shared/site";
import { FinalCall } from "./final/final-call";
import { Hero } from "./hero/hero";
import { HowItWorks } from "./how/how-it-works";
import { Install } from "./install/install";
import { Moment } from "./moment/moment";
import { HomeMotion } from "./motion/home-motion";
import { Problem } from "./problem/problem";
import { Scenes } from "./scenes/scenes";
import { Trust } from "./trust/trust";
import { WorksWith } from "./works/works-with";

const SOFTWARE_SCHEMA = {
  "@context": SCHEMA_CONTEXT,
  "@type": "SoftwareApplication",
  "@id": SCHEMA_ID.software,
  name: SITE_NAME,
  url: absoluteUrl("/"),
  description: SITE_DESCRIPTION,
  image: ogImageNode(),
  applicationCategory: "DeveloperApplication",
  applicationSubCategory: "Terminal UI for coding agents",
  operatingSystem: "Linux, macOS",
  inLanguage: SITE_LANGUAGE,
  license: LICENSE_URL,
  isAccessibleForFree: true,
  softwareVersion: CLI_VERSION,
  downloadUrl: NPM_URL,
  softwareRequirements:
    "Bun 1.3 or newer; Rex or tmux; a coding agent that runs shell commands, such as Claude Code, OpenCode or Pi",
  keywords: "coding agent, agent skill, Claude Code, OpenCode, Pi, Codex, Gemini CLI, tmux, Rex, terminal UI",
  author: reference(SCHEMA_ID.author),
  publisher: reference(SCHEMA_ID.author),
  sameAs: [REPO_URL, NPM_URL, SKILLS_PAGE_URL],
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export function HomePage() {
  return (
    <>
      <JsonLd data={SOFTWARE_SCHEMA} />
      <HomeMotion>
        <Hero />
        <Problem />
        <Moment />
        <HowItWorks />
        <Trust />
        <Scenes />
        <WorksWith />
        <Install />
        <FinalCall />
      </HomeMotion>
    </>
  );
}

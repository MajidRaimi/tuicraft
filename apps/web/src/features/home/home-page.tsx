import "./styles/home.css";
import "./styles/machine.css";
import "./styles/film.css";
import { JsonLd } from "@/shared/seo/json-ld";
import { CLI_VERSION, NPM_URL, REPO_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/shared/site";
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
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Linux, macOS",
  license: "https://opensource.org/licenses/MIT",
  codeRepository: REPO_URL,
  softwareVersion: CLI_VERSION,
  downloadUrl: NPM_URL,
  softwareRequirements:
    "Bun 1.3 or newer; Rex or tmux; a coding agent that runs shell commands, such as Claude Code, OpenCode or Pi",
  keywords: "coding agent, agent skill, Claude Code, OpenCode, Pi, Codex, Gemini CLI, tmux, Rex, terminal UI",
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

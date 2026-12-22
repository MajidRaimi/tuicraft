import Image from "next/image";
import { LOGOS, type LogoAsset, type LogoKey } from "./logos";

interface LogoProps {
  id: LogoKey;
  className?: string | undefined;
  decorative?: boolean;
}

export function Logo({ id, className, decorative = false }: LogoProps) {
  const logo: LogoAsset = LOGOS[id];
  const alt = decorative ? "" : logo.name;
  if (!logo.dark) {
    return (
      <Image
        src={logo.light.src}
        alt={alt}
        width={logo.light.width}
        height={logo.light.height}
        className={className}
        loading="lazy"
      />
    );
  }
  return (
    <>
      <Image
        src={logo.light.src}
        alt={alt}
        width={logo.light.width}
        height={logo.light.height}
        className={["when-light", className].filter(Boolean).join(" ")}
        loading="lazy"
      />
      <Image
        src={logo.dark.src}
        alt={alt}
        width={logo.dark.width}
        height={logo.dark.height}
        className={["when-dark", className].filter(Boolean).join(" ")}
        loading="lazy"
      />
    </>
  );
}

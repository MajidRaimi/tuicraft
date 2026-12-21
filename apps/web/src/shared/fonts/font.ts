import localFont from "next/font/local";

export const jetbrainsMono = localFont({
  src: "./jetbrains-mono-variable.woff2",
  variable: "--font-jetbrains",
  weight: "100 800",
  display: "swap",
  preload: true,
  fallback: ["ui-monospace", "SF Mono", "Menlo", "Consolas", "Liberation Mono", "monospace"],
  adjustFontFallback: false,
});

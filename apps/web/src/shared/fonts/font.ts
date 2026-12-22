import localFont from "next/font/local";

export const jetbrainsMono = localFont({
  src: "./jetbrains-mono-variable.woff2",
  variable: "--font-jetbrains",
  weight: "100 800",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "SF Mono", "Menlo", "Consolas", "Liberation Mono", "monospace"],
  adjustFontFallback: false,
});

export const plexSans = localFont({
  src: [
    { path: "./plex-sans-400.woff2", weight: "400", style: "normal" },
    { path: "./plex-sans-500.woff2", weight: "500", style: "normal" },
    { path: "./plex-sans-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-plex",
  display: "swap",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

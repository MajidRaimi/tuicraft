export type Rgb = readonly [number, number, number];

export const hexColorPattern = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

const channelMax = 255;
const srgbLinearThreshold = 0.04045;
const srgbLinearSlope = 12.92;
const srgbOffset = 0.055;
const srgbGamma = 2.4;
const luminanceWeights = { red: 0.2126, green: 0.7152, blue: 0.0722 } as const;
const contrastFlare = 0.05;

export const midpointLuminance = Math.sqrt((1 + contrastFlare) * contrastFlare) - contrastFlare;

function expandShortHex(digits: string): string {
  return digits.length === 3
    ? digits
        .split("")
        .map((digit) => digit + digit)
        .join("")
    : digits;
}

export function hexToRgb(hex: string): Rgb | null {
  const digits = hexColorPattern.exec(hex.trim())?.[1];
  if (!digits) return null;
  const full = expandShortHex(digits);
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

function linearChannel(channel: number): number {
  const scaled = channel / channelMax;
  return scaled <= srgbLinearThreshold
    ? scaled / srgbLinearSlope
    : ((scaled + srgbOffset) / (1 + srgbOffset)) ** srgbGamma;
}

export function relativeLuminance([red, green, blue]: Rgb): number {
  return (
    luminanceWeights.red * linearChannel(red) +
    luminanceWeights.green * linearChannel(green) +
    luminanceWeights.blue * linearChannel(blue)
  );
}

export function contrastRatio(foreground: Rgb, background: Rgb): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + contrastFlare) / (Math.min(first, second) + contrastFlare);
}

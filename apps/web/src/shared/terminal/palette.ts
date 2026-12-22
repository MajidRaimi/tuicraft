const BASE_COLORS = [
  "#000000",
  "#cd0000",
  "#00cd00",
  "#cdcd00",
  "#0000ee",
  "#cd00cd",
  "#00cdcd",
  "#e5e5e5",
  "#7f7f7f",
  "#ff0000",
  "#00ff00",
  "#ffff00",
  "#5c5cff",
  "#ff00ff",
  "#00ffff",
  "#ffffff",
];

const CUBE_STEPS = [0, 95, 135, 175, 215, 255];

function channel(value: number): string {
  return value.toString(16).padStart(2, "0");
}

function cubeColor(index: number): string {
  const offset = index - 16;
  const red = CUBE_STEPS[Math.floor(offset / 36) % 6] ?? 0;
  const green = CUBE_STEPS[Math.floor(offset / 6) % 6] ?? 0;
  const blue = CUBE_STEPS[offset % 6] ?? 0;
  return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

function greyColor(index: number): string {
  const level = 8 + (index - 232) * 10;
  return `#${channel(level).repeat(3)}`;
}

export function xtermColor(index: number): string {
  if (index < 16) return BASE_COLORS[index] ?? "#ffffff";
  if (index < 232) return cubeColor(index);
  return greyColor(Math.min(index, 255));
}

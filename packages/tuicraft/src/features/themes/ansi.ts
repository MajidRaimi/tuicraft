import type { Rgb } from "./color.ts";

const rxvtBasePalette: readonly Rgb[] = [
  [0, 0, 0],
  [205, 0, 0],
  [0, 205, 0],
  [205, 205, 0],
  [0, 0, 205],
  [205, 0, 205],
  [0, 205, 205],
  [229, 229, 229],
  [77, 77, 77],
  [255, 0, 0],
  [0, 255, 0],
  [255, 255, 0],
  [0, 0, 255],
  [255, 0, 255],
  [0, 255, 255],
  [255, 255, 255],
];

const lastIndex = 255;
const cubeStart = 16;
const cubeSide = 6;
const cubeLevels = [0, 95, 135, 175, 215, 255] as const;
const greyRampStart = 232;
const greyRampFirstLevel = 8;
const greyRampStep = 10;

function cubeLevel(step: number): number {
  return cubeLevels[step] ?? 0;
}

function cubeColor(index: number): Rgb {
  const offset = index - cubeStart;
  const red = Math.floor(offset / (cubeSide * cubeSide));
  const green = Math.floor(offset / cubeSide) % cubeSide;
  const blue = offset % cubeSide;
  return [cubeLevel(red), cubeLevel(green), cubeLevel(blue)];
}

function greyRampColor(index: number): Rgb {
  const level = greyRampFirstLevel + (index - greyRampStart) * greyRampStep;
  return [level, level, level];
}

export function ansiIndexToRgb(index: number): Rgb | null {
  if (!Number.isInteger(index) || index < 0 || index > lastIndex) return null;
  if (index < cubeStart) return rxvtBasePalette[index] ?? null;
  return index >= greyRampStart ? greyRampColor(index) : cubeColor(index);
}

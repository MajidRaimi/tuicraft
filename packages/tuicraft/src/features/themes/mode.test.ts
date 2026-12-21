import { describe, expect, test } from "bun:test";
import { ansiIndexToRgb } from "./ansi.ts";
import {
  envModeSignals,
  modeFromBackground,
  modeFromColorFgBg,
  parseForcedMode,
  resolveThemeMode,
} from "./mode.ts";
import { presets } from "./presets/catalog.ts";

describe("modeFromBackground", () => {
  test.each([
    ["#000000", "dark"],
    ["#ffffff", "light"],
    ["#1e1e2e", "dark"],
    ["#eff1f5", "light"],
    ["#fbf1c7", "light"],
    ["#808080", "light"],
    ["#606060", "dark"],
    ["#fff", "light"],
  ] as const)("%s reads as %s", (hex, mode) => {
    expect(modeFromBackground(hex)).toBe(mode);
  });

  test("returns null for missing or invalid colours", () => {
    expect(modeFromBackground(null)).toBeNull();
    expect(modeFromBackground(undefined)).toBeNull();
    expect(modeFromBackground("")).toBeNull();
    expect(modeFromBackground("rgb(0,0,0)")).toBeNull();
    expect(modeFromBackground("#12345")).toBeNull();
  });

  test("agrees with every preset background", () => {
    for (const theme of presets) {
      expect(modeFromBackground(theme.dark.background)).toBe("dark");
      expect(modeFromBackground(theme.light.background)).toBe("light");
    }
  });
});

describe("modeFromColorFgBg", () => {
  test.each([
    ["15;0", "dark"],
    ["0;15", "light"],
    ["0;default;15", "light"],
    ["15;default;0", "dark"],
    ["0;7", "light"],
    ["7;8", "dark"],
    ["0;4", "dark"],
    ["0;231", "light"],
    ["15;232", "dark"],
    ["0;255", "light"],
  ] as const)("%s reads as %s", (value, mode) => {
    expect(modeFromColorFgBg(value)).toBe(mode);
  });

  test.each([undefined, null, "", "default", "15;default", "0;256", "0;-1", "0;x"])(
    "%p gives no answer",
    (value) => {
      expect(modeFromColorFgBg(value)).toBeNull();
    },
  );
});

describe("ansiIndexToRgb", () => {
  test("maps the cube and the grey ramp", () => {
    expect(ansiIndexToRgb(16)).toEqual([0, 0, 0]);
    expect(ansiIndexToRgb(196)).toEqual([255, 0, 0]);
    expect(ansiIndexToRgb(231)).toEqual([255, 255, 255]);
    expect(ansiIndexToRgb(232)).toEqual([8, 8, 8]);
    expect(ansiIndexToRgb(255)).toEqual([238, 238, 238]);
    expect(ansiIndexToRgb(1.5)).toBeNull();
  });
});

describe("parseForcedMode", () => {
  test("accepts light and dark in any case", () => {
    expect(parseForcedMode("light")).toBe("light");
    expect(parseForcedMode(" DARK ")).toBe("dark");
  });

  test("ignores anything else", () => {
    expect(parseForcedMode(undefined)).toBeNull();
    expect(parseForcedMode("auto")).toBeNull();
  });
});

describe("resolveThemeMode", () => {
  test("defaults to dark with no signals", () => {
    expect(resolveThemeMode({})).toBe("dark");
  });

  test("forced mode beats every terminal signal", () => {
    expect(
      resolveThemeMode({ forced: "light", terminal: "dark", background: "dark", colorFgBg: "dark" }),
    ).toBe("light");
  });

  test("terminal report beats background and COLORFGBG", () => {
    expect(resolveThemeMode({ terminal: "light", background: "dark", colorFgBg: "dark" })).toBe("light");
  });

  test("background beats COLORFGBG", () => {
    expect(resolveThemeMode({ terminal: null, background: "light", colorFgBg: "dark" })).toBe("light");
  });

  test("COLORFGBG is used when nothing else answers", () => {
    expect(resolveThemeMode({ terminal: null, background: null, colorFgBg: "light" })).toBe("light");
  });
});

describe("envModeSignals", () => {
  test("reads TUICRAFT_MODE and COLORFGBG", () => {
    expect(envModeSignals({ TUICRAFT_MODE: "light", COLORFGBG: "15;0" })).toEqual({
      forced: "light",
      colorFgBg: "dark",
    });
    expect(envModeSignals({})).toEqual({ forced: null, colorFgBg: null });
  });
});

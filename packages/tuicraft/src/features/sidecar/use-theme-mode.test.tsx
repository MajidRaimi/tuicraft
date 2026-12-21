import { afterEach, beforeEach, expect, test } from "bun:test";
import type { TestRendererSetup } from "@opentui/core/testing";
import { testRender } from "@opentui/react/test-utils";
import { act } from "react";
import { useThemeMode } from "./use-theme-mode.ts";

const lightReply = "\u001b]11;rgb:ffff/ffff/ffff\u001b\\";
const darkReply = "\u001b]11;rgb:0000/0000/0000\u001b\\";

const savedEnv = { mode: process.env.TUICRAFT_MODE, colorFgBg: process.env.COLORFGBG };
let setup: TestRendererSetup | null = null;

function ModeProbe() {
  return <text>{`mode:${useThemeMode()}`}</text>;
}

async function renderProbe(): Promise<TestRendererSetup> {
  setup = await testRender(<ModeProbe />, { width: 20, height: 2 });
  await setup.renderOnce();
  return setup;
}

async function reply(target: TestRendererSetup, sequence: string): Promise<void> {
  await act(async () => {
    target.mockInput.pressKey(sequence);
  });
  await target.renderOnce();
}

function restore(key: "TUICRAFT_MODE" | "COLORFGBG", value: string | undefined): void {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

beforeEach(() => {
  delete process.env.TUICRAFT_MODE;
  delete process.env.COLORFGBG;
});

afterEach(async () => {
  await setup?.dispose();
  setup = null;
  restore("TUICRAFT_MODE", savedEnv.mode);
  restore("COLORFGBG", savedEnv.colorFgBg);
});

test("defaults to dark when the terminal stays silent", async () => {
  const { captureCharFrame } = await renderProbe();
  expect(captureCharFrame()).toContain("mode:dark");
});

test("uses COLORFGBG when the terminal stays silent", async () => {
  process.env.COLORFGBG = "0;15";
  const { captureCharFrame } = await renderProbe();
  expect(captureCharFrame()).toContain("mode:light");
});

test("follows the terminal background reply live", async () => {
  const probe = await renderProbe();
  await reply(probe, lightReply);
  expect(probe.captureCharFrame()).toContain("mode:light");
  await reply(probe, darkReply);
  expect(probe.captureCharFrame()).toContain("mode:dark");
});

test("TUICRAFT_MODE wins over the terminal", async () => {
  process.env.TUICRAFT_MODE = "light";
  const probe = await renderProbe();
  await reply(probe, darkReply);
  expect(probe.captureCharFrame()).toContain("mode:light");
});

import { describe, expect, test } from "bun:test";
import {
  asList,
  asNumbers,
  atPath,
  bindingOf,
  displayValue,
  fill,
  fitText,
  formatNumber,
  isNumeric,
  placeholderText,
  textOf,
  textWidth,
  toNumber,
  truncate,
} from "./resolve.ts";

describe("bound values", () => {
  test("walks dotted paths and stops at missing keys", () => {
    expect(atPath({ a: { b: [1, 2] } }, "a.b.1")).toBe(2);
    expect(atPath({ a: null }, "a.b")).toBeUndefined();
    expect(atPath("x", undefined)).toBe("x");
  });

  test("fills known placeholders and keeps unknown ones", () => {
    expect(fill("{a} and {b}", { a: "1" })).toBe("1 and {b}");
  });

  test("reads bind and path from block props without casting", () => {
    expect(bindingOf({ bind: "ci", path: "runs" })).toEqual({ bind: "ci", path: "runs" });
    expect(bindingOf({ bind: 3 })).toEqual({ bind: undefined, path: undefined });
    expect(bindingOf(null)).toEqual({ bind: undefined, path: undefined });
  });

  test("coerces lists and numbers", () => {
    expect(asList([1])).toEqual([1]);
    expect(asList({ a: 1 })).toEqual([]);
    expect(toNumber(" 4.5 ")).toBe(4.5);
    expect(toNumber("")).toBeUndefined();
    expect(toNumber(Number.NaN)).toBeUndefined();
    expect(asNumbers([1, "2", "x", null])).toEqual([1, 2]);
    expect(asNumbers("3, 4 5")).toEqual([3, 4, 5]);
  });

  test("recognizes numeric cells", () => {
    expect(["12", "1,204", "-3.5", "42%", 7].every(isNumeric)).toBe(true);
    expect(["", "%", "1.2.3", "v2", Number.POSITIVE_INFINITY].some(isNumeric)).toBe(false);
  });

  test("turns values into display text", () => {
    expect(displayValue(null)).toBe("");
    expect(displayValue(true)).toBe("true");
    expect(displayValue({ a: 1 })).toBe('{"a":1}');
    expect(textOf(["a", "b"])).toBe("a\nb");
    expect(textOf({ a: 1 })).toBe('{\n  "a": 1\n}');
    expect(textOf(42)).toBe("42");
    expect(textOf(undefined)).toBe("");
    expect(formatNumber(12840.456)).toBe("12,840.46");
  });
});

describe("text fitting", () => {
  test("counts code points and truncates with an ellipsis", () => {
    expect(textWidth("✓ ok")).toBe(4);
    expect(truncate("abcdef", 4)).toBe("abc…");
    expect(truncate("abc", 4)).toBe("abc");
    expect(truncate("abc", 0)).toBe("");
  });

  test("pads to a width on either side", () => {
    expect(fitText("ab", 4)).toBe("ab  ");
    expect(fitText("ab", 4, "right")).toBe("  ab");
    expect(fitText("abcdef", 4, "right")).toBe("abc…");
  });

  test("describes a source that has no value yet", () => {
    expect(placeholderText({ status: "loading", value: undefined, updatedAt: 0 }, 0, "Empty")).toBe(
      "⠋ Loading",
    );
    expect(placeholderText({ status: "ready", value: [], updatedAt: 0 }, 0, "Empty")).toBe("Empty");
    expect(placeholderText(undefined, 0, "Empty")).toBe("Empty");
  });
});

import { describe, expect, test } from "vitest";
import { formatNumber } from "./number";

describe("formatNumber", () => {
  test.each<[number, string]>([
    [0, "0"],
    [1000, "1,000"],
    [1000000, "1,000,000"],
    [-1000, "-1,000"],
    [1.5, "1.5"],
    [0.001, "0.001"],
  ])("formatNumber(%s) returns %s in en-US", (input, expected) => {
    expect(formatNumber(input, "en-US")).toBe(expected);
  });

  test.each<[number, string]>([
    [0, "0"],
    [1000, "1\u00a0000"],
    [1000000, "1\u00a0000\u00a0000"],
    [-1000, "-1\u00a0000"],
    [1.5, "1,5"],
    [0.001, "0,001"],
  ])("formatNumber(%s) returns %s in fr-CA", (input, expected) => {
    expect(formatNumber(input, "fr-CA")).toBe(expected);
  });
});

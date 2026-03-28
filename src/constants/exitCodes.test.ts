import { describe, expect, test } from "vitest";
import { ExitCodes } from "./exitCodes";

describe("ExitCodes", () => {
  test("success must be 0", () => {
    expect(ExitCodes.success).toBe(0);
  });

  test("uses every number from 0 to length - 1 exactly once", () => {
    const values = Object.values(ExitCodes).sort((a, b) => a - b);
    expect(values).toEqual(Array.from({ length: values.length }, (_, i) => i));
  });
});

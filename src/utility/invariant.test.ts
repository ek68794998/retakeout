import { describe, expect, test } from "vitest";
import { invariant } from "./invariant";

describe("invariant", () => {
  test.each<unknown>([
    true,
    1,
    "hello",
    {},
    [],
  ])("does not throw for truthy value: %o", (value) => {
    expect(() => invariant(value)).not.toThrow();
  });

  test.each<unknown>([
    false,
    null,
    undefined,
  ])("throws for falsy value: %o", (value) => {
    expect(() => invariant(value)).toThrow(Error);
  });

  test.each<[unknown, string]>([
    [false, "Assertion failed on value 'false'."],
    [null, "Assertion failed on value 'null'."],
    [undefined, "Assertion failed on value 'undefined'."],
  ])("throws default message for %o", (value, message) => {
    expect(() => invariant(value)).toThrow(message);
  });

  test("throws with string message when provided", () => {
    expect(() => invariant(false, "custom error")).toThrow("custom error");
  });

  test("throws with Error object when provided", () => {
    const err = new Error("explicit error");
    expect(() => invariant(false, err)).toThrow(err);
  });

  test.each<[string, () => string | Error, string | Error]>([
    ["string result", () => "lazy error message", "lazy error message"],
    [
      "Error result",
      () => new Error("lazy error object"),
      new Error("lazy error object"),
    ],
  ])("calls failure function and throws its %s", (_label, failure, expected) => {
    expect(() => invariant(false, failure)).toThrow(expected);
  });

  test("does not call failure function when value is truthy", () => {
    let called = false;
    invariant(true, () => {
      called = true;
      return "should not be called";
    });
    expect(called).toBe(false);
  });

  test("narrows type after assertion", () => {
    const value: string | undefined = "hello";
    invariant(value);

    // TypeScript should narrow value to string here
    expect(value.length).toBeGreaterThan(0);
  });
});

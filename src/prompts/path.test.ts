import type { autocomplete } from "@clack/prompts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { mockPartialAsCompleteObject } from "../__tests__/utilities";
import { invariant } from "../utility/invariant";
import { path } from "./path";

const mockAutocomplete =
  vi.fn<
    (
      ...args: Parameters<typeof autocomplete>
    ) => ReturnType<typeof autocomplete>
  >();

vi.mock("@clack/prompts", () => ({
  autocomplete: (...args: Parameters<typeof autocomplete>) =>
    mockAutocomplete(...args),
}));

const lastCallArg = () => {
  const value = mockAutocomplete.mock.lastCall?.[0];
  invariant(value);

  return value;
};

describe("path", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("validate", () => {
    test.each<[string, string | string[] | undefined, string | undefined]>([
      ["array value", ["a", "b"], undefined],
      ["undefined", undefined, "Please select a path"],
      ["empty string", "", "Please select a path"],
    ])("returns %s result for %o (no user validate)", async (_label, value, expected) => {
      await path({ message: "test" });

      const { validate } = lastCallArg();
      invariant(validate);

      expect(validate(value)).toBe(expected);
    });

    test("returns undefined for truthy value when no user validate is provided", async () => {
      await path({ message: "test" });

      const { validate } = lastCallArg();
      invariant(validate);

      expect(validate("/some/path")).toBeUndefined();
    });

    test("calls user-supplied validate with the truthy value", async () => {
      const userValidate = vi.fn().mockReturnValue("must be absolute");
      await path({ message: "test", validate: userValidate });

      const { validate } = lastCallArg();
      invariant(validate);

      expect(validate("/some/path")).toBe("must be absolute");
      expect(userValidate).toHaveBeenCalledWith("/some/path");
    });

    test("returns undefined when user-supplied validate returns undefined", async () => {
      const userValidate = vi.fn().mockReturnValue(undefined);
      await path({ message: "test", validate: userValidate });

      const { validate } = lastCallArg();
      invariant(validate);

      expect(validate("/some/path")).toBeUndefined();
    });

    test("does not call user-supplied validate for falsy value", async () => {
      const userValidate = vi.fn();
      await path({ message: "test", validate: userValidate });

      const { validate } = lastCallArg();
      invariant(validate);

      validate(undefined);
      expect(userValidate).not.toHaveBeenCalled();
    });
  });

  describe("options", () => {
    test("returns empty array for empty user input", async () => {
      await path({ message: "test" });

      const { options } = lastCallArg();
      invariant(typeof options === "function");

      expect(options.call(mockPartialAsCompleteObject({}))).toEqual([]);
    });
  });
});

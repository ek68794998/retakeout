import { describe, expect, test } from "vitest";
import { toError } from "./error";

describe("toError", () => {
  describe("when given an Error instance", () => {
    test("returns the same Error instance", () => {
      const err = new Error("original");
      expect(toError(err)).toBe(err);
    });

    test("returns Error unchanged when no context provided", () => {
      const err = new Error("original");
      expect(toError(err).message).toBe("original");
    });

    test("prepends context to message when context provided", () => {
      const err = new Error("original");
      expect(toError(err, "ctx").message).toBe("ctx: original");
    });

    test("mutates the original Error message when context provided", () => {
      const err = new Error("original");
      toError(err, "ctx");
      expect(err.message).toBe("ctx: original");
    });
  });

  describe("when given a primitive", () => {
    test.each<[unknown, string]>([
      ["some string", "some string"],
      [42, "42"],
      [BigInt(9007199254740991), "9007199254740991"],
      [true, "true"],
      [false, "false"],
    ])("converts %o to Error with message %s", (value, expected) => {
      expect(toError(value).message).toBe(expected);
    });

    test("converts symbol to Error", () => {
      const sym = Symbol("test");
      expect(toError(sym).message).toBe("Symbol(test)");
    });

    test("converts undefined to Error with 'Unknown error'", () => {
      expect(toError(undefined).message).toBe("Unknown error");
    });

    test("JSON-stringifies objects", () => {
      expect(toError({ code: 404 }).message).toBe('{"code":404}');
    });

    test("JSON-stringifies arrays", () => {
      expect(toError([1, 2, 3]).message).toBe("[1,2,3]");
    });
  });

  describe("with context on primitives", () => {
    test.each<[unknown, string, string]>([
      ["msg", "ctx", "ctx: msg"],
      [404, "ctx", "ctx: 404"],
      [undefined, "ctx", "ctx: Unknown error"],
      [{ code: 1 }, "ctx", 'ctx: {"code":1}'],
    ])("prepends context to %o", (value, context, expected) => {
      expect(toError(value, context).message).toBe(expected);
    });
  });

  describe("return type", () => {
    test("always returns an Error instance", () => {
      expect(toError("oops")).toBeInstanceOf(Error);
      expect(toError(null)).toBeInstanceOf(Error);
      expect(toError(undefined)).toBeInstanceOf(Error);
      expect(toError({ x: 1 })).toBeInstanceOf(Error);
    });
  });
});

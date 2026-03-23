import { describe, expect, test } from "vitest";
import { entriesOf, fromEntries, keysOf } from "./object";

describe("entriesOf", () => {
  test.each<[string, object, [PropertyKey, unknown][]]>([
    ["empty object", {}, []],
    ["single entry", { a: 1 }, [["a", 1]]],
    [
      "multiple entries",
      { a: 1, b: "two", c: true },
      [
        ["a", 1],
        ["b", "two"],
        ["c", true],
      ],
    ],
    [
      "numeric keys",
      { 0: "zero", 1: "one" }, // eslint-disable-line @typescript-eslint/naming-convention
      [
        ["0", "zero"],
        ["1", "one"],
      ],
    ],
  ])("%s", (_label, obj, expected) => {
    expect(entriesOf(obj)).toEqual(Object.entries(obj));
    expect(entriesOf(obj)).toEqual(expected);
  });

  test("preserves key and value type narrowing", () => {
    const obj = { x: 1, y: "hello" } as const;
    const entries = entriesOf(obj);

    // TypeScript should infer entries as ["x" | "y", 1 | "hello"][]
    const typedEntries: ["x" | "y", 1 | "hello"][] = entries;

    expect(typedEntries).toEqual([
      ["x", 1],
      ["y", "hello"],
    ]);
  });
});

describe("keysOf", () => {
  test.each<[string, object, PropertyKey[]]>([
    ["empty object", {}, []],
    ["single key", { a: 1 }, ["a"]],
    ["multiple keys", { a: 1, b: "two", c: true }, ["a", "b", "c"]],
    ["numeric keys", { 0: "zero", 1: "one" }, ["0", "1"]], // eslint-disable-line @typescript-eslint/naming-convention
  ])("%s", (_label, obj, expected) => {
    expect(keysOf(obj)).toEqual(Object.keys(obj));
    expect(keysOf(obj)).toEqual(expected);
  });

  test("preserves key type narrowing", () => {
    const obj = { x: 1, y: 2 } as const;
    const keys = keysOf(obj);

    // TypeScript should infer keys as ("x" | "y")[]
    const typedKeys: ("x" | "y")[] = keys;

    expect(typedKeys).toEqual(["x", "y"]);
  });
});

describe("fromEntries", () => {
  test.each<[string, [PropertyKey, unknown][], Record<PropertyKey, unknown>]>([
    ["empty array", [], {}],
    ["single entry", [["a", 1]], { a: 1 }],
    [
      "multiple entries",
      [
        ["a", 1],
        ["b", "two"],
        ["c", true],
      ],
      { a: 1, b: "two", c: true },
    ],
    [
      "numeric string keys",
      [
        ["0", "zero"],
        ["1", "one"],
      ],
      { 0: "zero", 1: "one" }, // eslint-disable-line @typescript-eslint/naming-convention
    ],
  ])("%s", (_label, entries, expected) => {
    expect(fromEntries(entries)).toEqual(Object.fromEntries(entries));
    expect(fromEntries(entries)).toEqual(expected);
  });

  test("preserves key and value type narrowing", () => {
    const entries: ["x" | "y", number][] = [
      ["x", 1],
      ["y", 2],
    ];
    const result = fromEntries(entries);

    const typedResult: Record<"x" | "y", number> = result;

    expect(typedResult).toEqual({ x: 1, y: 2 });
  });
});

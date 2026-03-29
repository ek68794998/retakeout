import { describe, expect, test } from "vitest";
import { isValidFolderName } from "./fs";

describe("isValidFolderName", () => {
  describe("common rules (all OSes)", () => {
    test.each<[string]>([["mac"], ["linux"], ["windows"]])(
      "rejects empty string on %s",
      (os) => {
        expect(isValidFolderName("", os as "mac" | "linux" | "windows")).toBe(
          false,
        );
      },
    );

    test.each<[string]>([["mac"], ["linux"], ["windows"]])(
      "rejects names longer than 255 chars on %s",
      (os) => {
        expect(
          isValidFolderName(
            "a".repeat(256),
            os as "mac" | "linux" | "windows",
          ),
        ).toBe(false);
      },
    );

    test.each<[string]>([["mac"], ["linux"], ["windows"]])(
      "accepts names exactly 255 chars on %s",
      (os) => {
        expect(
          isValidFolderName(
            "a".repeat(255),
            os as "mac" | "linux" | "windows",
          ),
        ).toBe(true);
      },
    );
  });

  describe("mac", () => {
    test.each<[string, boolean]>([
      ["valid-folder", true],
      ["hello world", true],
      ["folder.name", true],
      ["CON", true],
      ["NUL", true],
      [".hidden", true],
      ["folder:name", false],
      ["folder/name", false],
      ["folder\0name", false],
    ])('isValidFolderName("%s") returns %s', (name, expected) => {
      expect(isValidFolderName(name, "mac")).toBe(expected);
    });
  });

  describe("linux", () => {
    test.each<[string, boolean]>([
      ["valid-folder", true],
      ["hello world", true],
      ["folder.name", true],
      ["CON", true],
      ["NUL", true],
      [".hidden", true],
      ["folder:name", true],
      ["folder/name", false],
      ["folder\0name", false],
    ])('isValidFolderName("%s") returns %s', (name, expected) => {
      expect(isValidFolderName(name, "linux")).toBe(expected);
    });
  });

  describe("windows", () => {
    test.each<[string, boolean]>([
      ["valid-folder", true],
      ["hello world", true],
      ["folder.name", true],
      ["folder\\name", false],
      ["folder/name", false],
      ["folder:name", false],
      ["folder*name", false],
      ["folder?name", false],
      ['folder"name', false],
      ["folder<name", false],
      ["folder>name", false],
      ["folder|name", false],
      ["trailing.", false],
      ["trailing ", false],
      ["CON", false],
      ["con", false],
      ["PRN", false],
      ["AUX", false],
      ["NUL", false],
      ["COM1", false],
      ["COM9", false],
      ["LPT1", false],
      ["LPT9", false],
      ["CON.txt", false],
      ["CONSOLE", true],
      ["NULLIFY", true],
    ])('isValidFolderName("%s") returns %s on windows', (name, expected) => {
      expect(isValidFolderName(name, "windows")).toBe(expected);
    });
  });
});

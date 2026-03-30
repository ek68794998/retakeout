import type { getOs } from "../utility/os";
import { describe, expect, test, vi } from "vitest";
import { getExtractTakeoutToPath, getRootDirectory } from "./helpers";

const mockGetOs = vi.fn<typeof getOs>();

vi.mock("../utility/os", () => ({
  getOs: () => mockGetOs(),
}));

describe("getRootDirectory", () => {
  test.each<[string, ReturnType<typeof getOs>]>([
    ["C:\\", "windows"],
    ["~/", "mac"],
    ["~/", "linux"],
  ])("returns %s for os=%s", (expected, os) => {
    mockGetOs.mockReturnValue(os);
    expect(getRootDirectory()).toBe(expected);
  });
});

describe("getExtractTakeoutToPath", () => {
  test.each<[string, string]>([
    ["~/", "~/retakeout"],
    ["/home/user", "/home/user/retakeout"],
    ["/Volumes/External", "/Volumes/External/retakeout"],
  ])("joins %s with retakeout subfolder", (root, expected) => {
    expect(getExtractTakeoutToPath(root)).toBe(expected);
  });
});

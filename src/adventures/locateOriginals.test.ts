import os from "node:os";
import type { isCancel, outro } from "@clack/prompts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { path } from "../prompts/path";
import { runLocateOriginalsAdventureAsync } from "./locateOriginals";

const mockIsCancel = vi.fn<(...args: Parameters<typeof isCancel>) => boolean>();
const mockOutro = vi.fn<(...args: Parameters<typeof outro>) => void>();
const mockPath =
  vi.fn<(...args: Parameters<typeof path>) => Promise<string | symbol>>();
const mockGetRootDirectory = vi.fn<() => string>().mockReturnValue("~/");

vi.mock("@clack/prompts", () => ({
  isCancel: (...args: Parameters<typeof isCancel>) => mockIsCancel(...args),
  outro: (...args: Parameters<typeof outro>) => mockOutro(...args),
}));

vi.mock("../prompts/path", () => ({
  path: (...args: Parameters<typeof path>) => mockPath(...args),
}));

vi.mock("./helpers", () => ({
  getRootDirectory: () => mockGetRootDirectory(),
}));

describe("runLocateOriginalsAdventureAsync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetRootDirectory.mockReturnValue("~/");
  });

  test("returns cancelled and calls outro when user cancels", async () => {
    mockPath.mockResolvedValue(Symbol("cancel"));
    mockIsCancel.mockReturnValue(true);

    const result = await runLocateOriginalsAdventureAsync();

    expect(result.code).toBe("cancelled");
    expect(mockOutro).toHaveBeenCalledWith("Aborted.");
  });

  test("returns success with path when user confirms a directory", async () => {
    const selectedPath = "/Users/user/Photos";
    mockPath.mockResolvedValue(selectedPath);
    mockIsCancel.mockReturnValue(false);

    const result = await runLocateOriginalsAdventureAsync();

    expect(result.code).toBe("success");
    if (result.code === "success") {
      expect(result.originalsFolderPath).toBe(selectedPath);
    }
    expect(mockOutro).not.toHaveBeenCalled();
  });

  test("passes correct options to path prompt", async () => {
    mockGetRootDirectory.mockReturnValue("/custom/root");
    mockPath.mockResolvedValue("/some/folder");
    mockIsCancel.mockReturnValue(false);

    await runLocateOriginalsAdventureAsync();

    expect(mockPath).toHaveBeenCalledWith(
      expect.objectContaining({
        directory: true,
        initialValue: os.homedir(),
        root: "/custom/root",
      }),
    );
  });
});

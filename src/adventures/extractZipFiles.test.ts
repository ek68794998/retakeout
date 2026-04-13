import { beforeEach, describe, expect, test, vi } from "vitest";
import { runExtractZipFilesAdventureAsync } from "./extractZipFiles";

const mockProgressInstance = {
  advance: vi.fn<(n: number) => void>(),
  message: vi.fn<(msg: string) => void>(),
  start: vi.fn<(msg: string) => void>(),
  stop: vi.fn<(msg: string) => void>(),
};
const mockProgress = vi.fn<(opts: unknown) => typeof mockProgressInstance>();
const mockExtractAllFromArchiveAsync =
  vi.fn<(source: string, target: string) => Promise<void>>();

vi.mock("@clack/prompts", () => ({
  progress: (opts: unknown) => mockProgress(opts),
}));

vi.mock("../utility/zip", () => ({
  extractAllFromArchiveAsync: (source: string, target: string) =>
    mockExtractAllFromArchiveAsync(source, target),
}));

describe("runExtractZipFilesAdventureAsync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockProgress.mockReturnValue(mockProgressInstance);
    mockExtractAllFromArchiveAsync.mockResolvedValue(undefined);
  });

  test("creates progress bar with correct max", async () => {
    const zipFiles = ["a.zip", "b.zip", "c.zip"];

    await runExtractZipFilesAdventureAsync("/source", "/target", zipFiles);

    expect(mockProgress).toHaveBeenCalledWith({ max: 3 });
  });

  test("returns success with no zip files", async () => {
    const result = await runExtractZipFilesAdventureAsync(
      "/source",
      "/target",
      [],
    );

    expect(result.code).toBe("success");
    expect(mockProgressInstance.start).toHaveBeenCalledWith(
      "Extracting ZIP files",
    );
    expect(mockProgressInstance.message).not.toHaveBeenCalled();
    expect(mockProgressInstance.advance).not.toHaveBeenCalled();
    expect(mockProgressInstance.stop).toHaveBeenCalledWith(
      expect.stringContaining("/target"),
    );
  });

  test("extracts each zip file with correct paths and returns success", async () => {
    const zipFiles = ["takeout-001.zip", "takeout-002.zip"];

    const result = await runExtractZipFilesAdventureAsync(
      "/source",
      "/target",
      zipFiles,
    );

    expect(result.code).toBe("success");
    expect(mockExtractAllFromArchiveAsync).toHaveBeenCalledTimes(2);
    expect(mockExtractAllFromArchiveAsync).toHaveBeenCalledWith(
      "/source/takeout-001.zip",
      "/target",
    );
    expect(mockExtractAllFromArchiveAsync).toHaveBeenCalledWith(
      "/source/takeout-002.zip",
      "/target",
    );
    expect(mockProgressInstance.message).toHaveBeenCalledTimes(2);
    expect(mockProgressInstance.advance).toHaveBeenCalledTimes(2);
    expect(mockProgressInstance.advance).toHaveBeenCalledWith(1);
  });
});

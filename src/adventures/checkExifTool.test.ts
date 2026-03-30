import type { note, outro } from "@clack/prompts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { runCheckExifToolAdventureAsync } from "./checkExifTool";

const mockNote = vi.fn<(...args: Parameters<typeof note>) => void>();
const mockOutro = vi.fn<(...args: Parameters<typeof outro>) => void>();
const mockWhichAsync = vi.fn<(command: string) => Promise<string | null>>();

vi.mock("@clack/prompts", () => ({
  note: (...args: Parameters<typeof mockNote>) => mockNote(...args),
  outro: (...args: Parameters<typeof mockOutro>) => mockOutro(...args),
}));

vi.mock("../utility/shell", () => ({
  whichAsync: (command: string) => mockWhichAsync(command),
}));

describe("runCheckExifToolAdventureAsync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("returns exifNotInstalled and shows instructions when exiftool is not found", async () => {
    mockWhichAsync.mockResolvedValue(null);

    const result = await runCheckExifToolAdventureAsync();

    expect(result.code).toBe("exifNotInstalled");
    expect(mockNote).toHaveBeenCalledWith(
      expect.stringContaining("https://exiftool.org/install.html"),
      "Unable to find exiftool",
    );
    expect(mockOutro).toHaveBeenCalledWith("Unable to continue.");
  });

  test("returns success when exiftool is found", async () => {
    mockWhichAsync.mockResolvedValue("/usr/local/bin/exiftool");

    const result = await runCheckExifToolAdventureAsync();

    expect(result.code).toBe("success");
    expect(mockNote).toHaveBeenCalledWith(
      "Using exiftool from: /usr/local/bin/exiftool",
      "Found exiftool",
    );
    expect(mockOutro).not.toHaveBeenCalled();
  });
});

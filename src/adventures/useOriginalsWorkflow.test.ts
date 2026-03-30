import { beforeEach, describe, expect, test, vi } from "vitest";
import { mockPartialAsCompleteObject } from "../__tests__/utilities";
import type { ExitCode } from "../constants/exitCodes";
import { getFileNameInfo } from "../googlePhotos/helpers";
import type { GoogleTakeoutMetadataFile } from "../googlePhotos/models";
import type { OriginalMediaFile } from "../originalPhotos/models";
import type { MockAdventure } from "./__tests__/types";
import type { runCopyOriginalsAdventureAsync } from "./copyOriginals";
import type { runDeleteTakeoutMediaAdventureAsync } from "./deleteTakeoutMedia";
import type { runIndexOriginalsAdventureAsync } from "./indexOriginals";
import type { runIndexTakeoutAdventureAsync } from "./indexTakeout";
import type { runMatchOriginalsAdventureAsync } from "./matchOriginals";
import { runUseOriginalsWorkflowAdventureAsync } from "./useOriginalsWorkflow";

const mockRunCopyOriginalsAdventureAsync =
  vi.fn<MockAdventure<typeof runCopyOriginalsAdventureAsync>>();
const mockRunDeleteTakeoutMediaAdventureAsync =
  vi.fn<MockAdventure<typeof runDeleteTakeoutMediaAdventureAsync>>();
const mockRunIndexOriginalsAdventureAsync =
  vi.fn<MockAdventure<typeof runIndexOriginalsAdventureAsync>>();
const mockRunIndexTakeoutAdventureAsync =
  vi.fn<MockAdventure<typeof runIndexTakeoutAdventureAsync>>();
const mockRunMatchOriginalsAdventureAsync =
  vi.fn<MockAdventure<typeof runMatchOriginalsAdventureAsync>>();

vi.mock("./copyOriginals", () => ({
  runCopyOriginalsAdventureAsync: (
    ...args: Parameters<typeof runCopyOriginalsAdventureAsync>
  ) => mockRunCopyOriginalsAdventureAsync(...args),
}));

vi.mock("./deleteTakeoutMedia", () => ({
  runDeleteTakeoutMediaAdventureAsync: (
    ...args: Parameters<typeof runDeleteTakeoutMediaAdventureAsync>
  ) => mockRunDeleteTakeoutMediaAdventureAsync(...args),
}));

vi.mock("./indexOriginals", () => ({
  runIndexOriginalsAdventureAsync: (
    ...args: Parameters<typeof runIndexOriginalsAdventureAsync>
  ) => mockRunIndexOriginalsAdventureAsync(...args),
}));

vi.mock("./indexTakeout", () => ({
  runIndexTakeoutAdventureAsync: (
    ...args: Parameters<typeof runIndexTakeoutAdventureAsync>
  ) => mockRunIndexTakeoutAdventureAsync(...args),
}));

vi.mock("./matchOriginals", () => ({
  runMatchOriginalsAdventureAsync: (
    ...args: Parameters<typeof runMatchOriginalsAdventureAsync>
  ) => mockRunMatchOriginalsAdventureAsync(...args),
}));

describe("runUseOriginalsWorkflowAdventureAsync", () => {
  const metadataFiles: GoogleTakeoutMetadataFile[] = [
    mockPartialAsCompleteObject<GoogleTakeoutMetadataFile>({
      fileNameInfo: getFileNameInfo("photo.json"),
    }),
  ];
  const originalFileMap: Record<string, OriginalMediaFile[]> = {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    "photo.jpg": [
      mockPartialAsCompleteObject<OriginalMediaFile>({
        path: "/originals/photo.jpg",
      }),
    ],
  };
  const matchedFiles = ["/takeout/photo.jpg"];

  beforeEach(() => {
    vi.resetAllMocks();
    mockRunIndexTakeoutAdventureAsync.mockResolvedValue({
      code: "success",
      metadataFiles,
    });
    mockRunIndexOriginalsAdventureAsync.mockResolvedValue({
      code: "success",
      originalFileMap,
    });
    mockRunMatchOriginalsAdventureAsync.mockResolvedValue({
      code: "success",
      takeoutMediaFilesWithExactMatch: matchedFiles,
    });
    mockRunDeleteTakeoutMediaAdventureAsync.mockResolvedValue({
      code: "success",
    });
    mockRunCopyOriginalsAdventureAsync.mockResolvedValue({ code: "success" });
  });

  test("returns success when all steps succeed", async () => {
    const result = await runUseOriginalsWorkflowAdventureAsync(
      "/originals",
      "/takeout",
    );

    expect(result.code).toBe("success");
  });

  test("calls each step with correct arguments", async () => {
    await runUseOriginalsWorkflowAdventureAsync("/originals", "/takeout");

    expect(mockRunIndexTakeoutAdventureAsync).toHaveBeenCalledWith("/takeout");
    expect(mockRunIndexOriginalsAdventureAsync).toHaveBeenCalledWith(
      "/originals",
    );
    expect(mockRunMatchOriginalsAdventureAsync).toHaveBeenCalledWith(
      metadataFiles,
      originalFileMap,
    );
    expect(mockRunDeleteTakeoutMediaAdventureAsync).toHaveBeenCalledWith(
      "/takeout",
      matchedFiles,
    );
    expect(mockRunCopyOriginalsAdventureAsync).toHaveBeenCalledWith(
      metadataFiles,
      originalFileMap,
    );
  });

  test.each<[string, Exclude<ExitCode, "success">]>([
    ["indexTakeout", "cancelled"],
    ["indexTakeout", "unexpectedErrors"],
  ])("returns %s code when indexTakeout returns %s", async (_step, code) => {
    mockRunIndexTakeoutAdventureAsync.mockResolvedValue({ code });

    const result = await runUseOriginalsWorkflowAdventureAsync(
      "/originals",
      "/takeout",
    );

    expect(result.code).toBe(code);
    expect(mockRunIndexOriginalsAdventureAsync).not.toHaveBeenCalled();
    expect(mockRunMatchOriginalsAdventureAsync).not.toHaveBeenCalled();
    expect(mockRunDeleteTakeoutMediaAdventureAsync).not.toHaveBeenCalled();
    expect(mockRunCopyOriginalsAdventureAsync).not.toHaveBeenCalled();
  });

  test("short-circuits and returns code when indexOriginals fails", async () => {
    mockRunIndexOriginalsAdventureAsync.mockResolvedValue({
      code: "cancelled",
    });

    const result = await runUseOriginalsWorkflowAdventureAsync(
      "/originals",
      "/takeout",
    );

    expect(result.code).toBe("cancelled");
    expect(mockRunMatchOriginalsAdventureAsync).not.toHaveBeenCalled();
    expect(mockRunDeleteTakeoutMediaAdventureAsync).not.toHaveBeenCalled();
    expect(mockRunCopyOriginalsAdventureAsync).not.toHaveBeenCalled();
  });

  test("short-circuits and returns code when matchOriginals fails", async () => {
    mockRunMatchOriginalsAdventureAsync.mockResolvedValue({
      code: "cancelled",
    });

    const result = await runUseOriginalsWorkflowAdventureAsync(
      "/originals",
      "/takeout",
    );

    expect(result.code).toBe("cancelled");
    expect(mockRunDeleteTakeoutMediaAdventureAsync).not.toHaveBeenCalled();
    expect(mockRunCopyOriginalsAdventureAsync).not.toHaveBeenCalled();
  });

  test("short-circuits and returns code when deleteTakeoutMedia fails", async () => {
    mockRunDeleteTakeoutMediaAdventureAsync.mockResolvedValue({
      code: "cancelled",
    });

    const result = await runUseOriginalsWorkflowAdventureAsync(
      "/originals",
      "/takeout",
    );

    expect(result.code).toBe("cancelled");
    expect(mockRunCopyOriginalsAdventureAsync).not.toHaveBeenCalled();
  });

  test("short-circuits and returns code when copyOriginals fails", async () => {
    mockRunCopyOriginalsAdventureAsync.mockResolvedValue({ code: "cancelled" });

    const result = await runUseOriginalsWorkflowAdventureAsync(
      "/originals",
      "/takeout",
    );

    expect(result.code).toBe("cancelled");
  });
});

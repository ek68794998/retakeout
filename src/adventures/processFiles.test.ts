import { beforeEach, describe, expect, test, vi } from "vitest";
import { runProcessFilesAdventureAsync } from "./processFiles";

type ProcessCallbacks = {
  error: (args: { error: Error; filePath: string }) => void;
  progress: (args: {
    albums?: number;
    files?: number;
    photoFolders?: number;
  }) => void;
  warning: (args: { message: string }) => void;
};

const mockSpinnerInstance = {
  message: vi.fn<(msg: string) => void>(),
  start: vi.fn<(msg: string) => void>(),
  stop: vi.fn<(msg: string) => void>(),
};
const mockSpinner = vi.fn<() => typeof mockSpinnerInstance>();
const mockProcessGooglePhotosTakeoutAsync =
  vi.fn<
    (path: string, callbacks: ProcessCallbacks, opts: unknown) => Promise<void>
  >();

vi.mock("@clack/prompts", () => ({
  spinner: () => mockSpinner(),
}));

vi.mock("../googlePhotos/processor", () => ({
  processGooglePhotosTakeoutAsync: (
    path: string,
    callbacks: ProcessCallbacks,
    opts: unknown,
  ) => mockProcessGooglePhotosTakeoutAsync(path, callbacks, opts),
}));

describe("runProcessFilesAdventureAsync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockSpinner.mockReturnValue(mockSpinnerInstance);
    mockProcessGooglePhotosTakeoutAsync.mockResolvedValue(undefined);
  });

  test("returns success with empty errors when no errors occur", async () => {
    const result = await runProcessFilesAdventureAsync(
      "/source",
      "byName",
      "America/New_York",
    );

    expect(result.code).toBe("success");
    if (result.code === "success") {
      expect(result.errors).toEqual([]);
    }
  });

  test("passes sourcePath, firstMatchLogic, and timeZone to processor", async () => {
    await runProcessFilesAdventureAsync(
      "/my/takeout",
      "byOrder",
      "Europe/London",
    );

    expect(mockProcessGooglePhotosTakeoutAsync).toHaveBeenCalledWith(
      "/my/takeout",
      expect.any(Object),
      { firstMatchLogic: "byOrder", timeZone: "Europe/London" },
    );
  });

  test("accumulates errors from the error callback", async () => {
    mockProcessGooglePhotosTakeoutAsync.mockImplementation(
      (_path, callbacks) => {
        callbacks.error({ error: new Error("bad EXIF"), filePath: "/a.jpg" });
        callbacks.error({ error: new Error("corrupt"), filePath: "/b.jpg" });
        return Promise.resolve();
      },
    );

    const result = await runProcessFilesAdventureAsync(
      "/source",
      "byName",
      "UTC",
    );

    expect(result.code).toBe("success");
    if (result.code === "success") {
      expect(result.errors).toEqual([
        "(ERROR) /a.jpg: bad EXIF",
        "(ERROR) /b.jpg: corrupt",
      ]);
    }
  });

  test("accumulates warnings from the warning callback", async () => {
    mockProcessGooglePhotosTakeoutAsync.mockImplementation(
      (_path, callbacks) => {
        callbacks.warning({ message: "missing metadata" });
        callbacks.warning({ message: "duplicate detected" });
        return Promise.resolve();
      },
    );

    const result = await runProcessFilesAdventureAsync(
      "/source",
      "byName",
      "UTC",
    );

    expect(result.code).toBe("success");
    if (result.code === "success") {
      expect(result.errors).toEqual([
        "(WARNING) missing metadata",
        "(WARNING) duplicate detected",
      ]);
    }
  });

  test("mixes errors and warnings in order received", async () => {
    mockProcessGooglePhotosTakeoutAsync.mockImplementation(
      (_path, callbacks) => {
        callbacks.error({ error: new Error("err1"), filePath: "/a.jpg" });
        callbacks.warning({ message: "warn1" });
        return Promise.resolve();
      },
    );

    const result = await runProcessFilesAdventureAsync(
      "/source",
      "byName",
      "UTC",
    );

    if (result.code === "success") {
      expect(result.errors).toEqual([
        "(ERROR) /a.jpg: err1",
        "(WARNING) warn1",
      ]);
    }
  });

  test("starts and stops spinner", async () => {
    await runProcessFilesAdventureAsync("/source", "byName", "UTC");

    expect(mockSpinnerInstance.start).toHaveBeenCalledWith(
      "Processing files...",
    );
    expect(mockSpinnerInstance.stop).toHaveBeenCalledOnce();
  });

  test("updates spinner message on progress", async () => {
    mockProcessGooglePhotosTakeoutAsync.mockImplementation(
      (_path, callbacks) => {
        callbacks.progress({ albums: 3, files: 10, photoFolders: 2 });
        return Promise.resolve();
      },
    );

    await runProcessFilesAdventureAsync("/source", "byName", "UTC");

    expect(mockSpinnerInstance.message).toHaveBeenCalledOnce();
  });
});

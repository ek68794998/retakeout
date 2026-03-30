import { beforeEach, describe, expect, test, vi } from "vitest";
import { invariant } from "../utility/invariant";
import { runResolveOriginalsDuplicatesAdventureAsync } from "./resolveOriginalsDuplicates";

const mockIsCancel = vi.fn<(value: unknown) => boolean>();
const mockLog = { warning: vi.fn<(msg: string) => void>() };
const mockOutro = vi.fn<(...args: unknown[]) => void>();
const mockSelect = vi.fn<(opts: unknown) => Promise<string | symbol>>();

vi.mock("@clack/prompts", () => ({
  isCancel: (value: unknown) => mockIsCancel(value),
  log: { warning: (msg: string) => mockLog.warning(msg) },
  outro: (...args: unknown[]) => mockOutro(...args),
  select: (opts: unknown) => mockSelect(opts),
}));

describe("runResolveOriginalsDuplicatesAdventureAsync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("returns cancelled and calls outro when user cancels", async () => {
    mockSelect.mockResolvedValue(Symbol("cancel"));
    mockIsCancel.mockReturnValue(true);

    const result = await runResolveOriginalsDuplicatesAdventureAsync([
      "photo.jpg",
    ]);

    expect(result.code).toBe("cancelled");
    expect(mockOutro).toHaveBeenCalledWith("Aborting.");
  });

  test("returns cancelled and calls outro when user selects abort", async () => {
    mockSelect.mockResolvedValue("abort");
    mockIsCancel.mockReturnValue(false);

    const result = await runResolveOriginalsDuplicatesAdventureAsync([
      "photo.jpg",
    ]);

    expect(result.code).toBe("cancelled");
    expect(mockOutro).toHaveBeenCalledWith("Aborting.");
  });

  test("returns success when user selects useFirst", async () => {
    mockSelect.mockResolvedValue("useFirst");
    mockIsCancel.mockReturnValue(false);

    const result = await runResolveOriginalsDuplicatesAdventureAsync([
      "photo.jpg",
    ]);

    expect(result.code).toBe("success");
    expect(mockOutro).not.toHaveBeenCalled();
  });

  test("logs warning listing all duplicate file names", async () => {
    mockSelect.mockResolvedValue("useFirst");
    mockIsCancel.mockReturnValue(false);

    await runResolveOriginalsDuplicatesAdventureAsync([
      "photo.jpg",
      "video.mp4",
    ]);

    expect(mockLog.warning).toHaveBeenCalledOnce();
    const message = mockLog.warning.mock.calls[0]?.[0];
    expect(message).toContain("photo.jpg");
    expect(message).toContain("video.mp4");
  });

  test("lists duplicate file names in sorted order", async () => {
    mockSelect.mockResolvedValue("useFirst");
    mockIsCancel.mockReturnValue(false);

    await runResolveOriginalsDuplicatesAdventureAsync([
      "zebra.jpg",
      "apple.jpg",
      "mango.jpg",
    ]);

    const message = mockLog.warning.mock.calls[0]?.[0];
    invariant(message);

    const applePos = message.indexOf("apple.jpg");
    const mangoPos = message.indexOf("mango.jpg");
    const zebraPos = message.indexOf("zebra.jpg");
    expect(applePos).toBeLessThan(mangoPos);
    expect(mangoPos).toBeLessThan(zebraPos);
  });
});

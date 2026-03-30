import type { isCancel, outro, select } from "@clack/prompts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { runChooseWorkflowAdventureAsync } from "./chooseWorkflow";

const mockIsCancel = vi.fn<(...args: Parameters<typeof isCancel>) => boolean>();
const mockOutro = vi.fn<(...args: Parameters<typeof outro>) => void>();
const mockSelect =
  vi.fn<(...args: Parameters<typeof select>) => Promise<string | symbol>>();

vi.mock("@clack/prompts", () => ({
  isCancel: (...args: Parameters<typeof isCancel>) => mockIsCancel(...args),
  outro: (...args: Parameters<typeof outro>) => mockOutro(...args),
  select: (...args: Parameters<typeof select>) => mockSelect(...args),
}));

describe("runChooseWorkflowAdventureAsync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  test("returns cancelled and calls outro when user cancels", async () => {
    mockSelect.mockResolvedValue(Symbol("cancel"));
    mockIsCancel.mockReturnValue(true);

    const result = await runChooseWorkflowAdventureAsync();

    expect(result.code).toBe("cancelled");
    expect(mockOutro).toHaveBeenCalledWith("Aborted.");
  });

  test.each<["noOriginals" | "hasOriginals"]>([
    ["noOriginals"],
    ["hasOriginals"],
  ])("returns success with workflow=%s", async (workflow) => {
    mockSelect.mockResolvedValue(workflow);
    mockIsCancel.mockReturnValue(false);

    const result = await runChooseWorkflowAdventureAsync();

    expect(result.code).toBe("success");
    if (result.code === "success") {
      expect(result.workflow).toBe(workflow);
    }
    expect(mockOutro).not.toHaveBeenCalled();
  });
});

import type { autocomplete, isCancel, outro } from "@clack/prompts";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { invariant } from "../utility/invariant";
import { runChooseTimeZoneAdventureAsync } from "./chooseTimeZone";

const mockAutocomplete =
  vi.fn<
    (...args: Parameters<typeof autocomplete>) => Promise<string | symbol>
  >();
const mockIsCancel = vi.fn<(...args: Parameters<typeof isCancel>) => boolean>();
const mockOutro = vi.fn<(...args: Parameters<typeof outro>) => void>();

vi.mock("@clack/prompts", () => ({
  autocomplete: (...args: Parameters<typeof autocomplete>) =>
    mockAutocomplete(...args),
  isCancel: (...args: Parameters<typeof isCancel>) => mockIsCancel(...args),
  outro: (...args: Parameters<typeof outro>) => mockOutro(...args),
}));

vi.mock("luxon", () => ({
  // eslint-disable-next-line @typescript-eslint/naming-convention
  DateTime: {
    local: () => ({ zoneName: "America/New_York" }),
  },
}));

describe("runChooseTimeZoneAdventureAsync", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue([
      "America/New_York",
      "America/Los_Angeles",
      "Europe/London",
      "Asia/Tokyo",
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("returns cancelled and calls outro when user cancels", async () => {
    mockAutocomplete.mockResolvedValue(Symbol("cancel"));
    mockIsCancel.mockReturnValue(true);

    const result = await runChooseTimeZoneAdventureAsync();

    expect(result.code).toBe("cancelled");
    expect(mockOutro).toHaveBeenCalledWith("Aborted.");
  });

  test("returns success with selected time zone", async () => {
    mockAutocomplete.mockResolvedValue("Europe/London");
    mockIsCancel.mockReturnValue(false);

    const result = await runChooseTimeZoneAdventureAsync();

    expect(result.code).toBe("success");
    if (result.code === "success") {
      expect(result.timeZone).toBe("Europe/London");
    }
    expect(mockOutro).not.toHaveBeenCalled();
  });

  test("uses local time zone as initial value", async () => {
    mockAutocomplete.mockResolvedValue("America/New_York");
    mockIsCancel.mockReturnValue(false);

    await runChooseTimeZoneAdventureAsync();

    expect(mockAutocomplete).toHaveBeenCalledWith(
      expect.objectContaining({ initialValue: "America/New_York" }),
    );
  });

  test("passes options sorted by label", async () => {
    mockAutocomplete.mockResolvedValue("Europe/London");
    mockIsCancel.mockReturnValue(false);

    await runChooseTimeZoneAdventureAsync();

    const opts = mockAutocomplete.mock.calls[0]?.[0];
    invariant(Array.isArray(opts?.options));

    const labels = opts.options.map((o) => o.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b)));
  });

  test.each<[string, string]>([
    ["America/New_York", "New York"],
    ["America/Los_Angeles", "Los Angeles"],
    ["Europe/London", "London"],
    ["Asia/Tokyo", "Tokyo"],
  ])("formats label for %s as %s", async (tz, expectedLabel) => {
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue([tz]);
    mockAutocomplete.mockResolvedValue(tz);
    mockIsCancel.mockReturnValue(false);

    await runChooseTimeZoneAdventureAsync();

    const opts = mockAutocomplete.mock.calls[0]?.[0];
    expect(opts?.options).toContainEqual({ label: expectedLabel, value: tz });
  });

  test("formats deeply nested time zone label with sub-region", async () => {
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue([
      "America/Indiana/Indianapolis",
    ]);
    mockAutocomplete.mockResolvedValue("America/Indiana/Indianapolis");
    mockIsCancel.mockReturnValue(false);

    await runChooseTimeZoneAdventureAsync();

    const opts = mockAutocomplete.mock.calls[0]?.[0];
    expect(opts?.options).toContainEqual({
      label: "Indiana (Indianapolis)",
      value: "America/Indiana/Indianapolis",
    });
  });
});

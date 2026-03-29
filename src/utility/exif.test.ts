import { DateTime } from "luxon";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  formatExifDateTime,
  formatExifOffset,
  readExifDataAsync,
  writeExifDataAsync,
} from "./exif";
import { invariant } from "./invariant";
import { runCommandWithArgsAsync } from "./shell.js";

vi.mock("./shell.js", () => ({
  runCommandWithArgsAsync: vi.fn(),
}));

const mockRun = vi.mocked(runCommandWithArgsAsync);

describe("formatExifDateTime", () => {
  test.each<[string, string]>([
    ["2024-01-15T10:30:00.000Z", "2024:01:15 10:30:00"],
    ["2023-12-31T23:59:59.000Z", "2023:12:31 23:59:59"],
    ["2000-06-01T00:00:00.000Z", "2000:06:01 00:00:00"],
    ["1999-07-04T14:05:09.000Z", "1999:07:04 14:05:09"],
  ])("formats %s as %s", (isoString, expected) => {
    const dt = DateTime.fromISO(isoString, { zone: "utc" });
    expect(formatExifDateTime(dt)).toBe(expected);
  });
});

describe("formatExifOffset", () => {
  test.each<[number, string]>([
    [0, "+00:00"],
    [60, "+01:00"],
    [330, "+05:30"],
    [345, "+05:45"],
    [720, "+12:00"],
    [-60, "-01:00"],
    [-300, "-05:00"],
    [-330, "-05:30"],
    [-720, "-12:00"],
  ])("converts %i minutes to %s", (offsetMinutes, expected) => {
    expect(formatExifOffset(offsetMinutes)).toBe(expected);
  });
});

describe("readExifDataAsync", () => {
  beforeEach(() => {
    mockRun.mockReset();
  });

  test("returns undefined when exiftool exits non-zero", async () => {
    mockRun.mockResolvedValueOnce({ exitCode: 1, stderr: "error", stdout: "" });
    expect(await readExifDataAsync("/path/to/file.jpg")).toBeUndefined();
  });

  test("returns parsed EXIF data on success", async () => {
    const exifObject = {
      /* eslint-disable @typescript-eslint/naming-convention */
      DateTimeOriginal: "2024:01:15 10:30:00",
      GPSLatitude: 37.7749,
      GPSLongitude: -122.4194,
      OffsetTimeOriginal: "+05:30",
      /* eslint-enable @typescript-eslint/naming-convention */
    };
    const exifJson = JSON.stringify([exifObject]);
    mockRun.mockResolvedValueOnce({
      exitCode: 0,
      stderr: "",
      stdout: exifJson,
    });

    const result = await readExifDataAsync("/path/to/file.jpg");
    expect(result).toEqual(exifObject);
  });

  test("returns data with only defined fields", async () => {
    const exifJson = JSON.stringify([
      {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        Software: "Adobe Photoshop",
      },
    ]);
    mockRun.mockResolvedValueOnce({
      exitCode: 0,
      stderr: "",
      stdout: exifJson,
    });

    const result = await readExifDataAsync("/path/to/file.jpg");
    expect(result?.Software).toBe("Adobe Photoshop");
    expect(result?.DateTimeOriginal).toBeUndefined();
  });

  test("coerces numeric Software field to string", async () => {
    const exifJson = JSON.stringify([
      {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        Software: 12,
      },
    ]);
    mockRun.mockResolvedValueOnce({
      exitCode: 0,
      stderr: "",
      stdout: exifJson,
    });

    const result = await readExifDataAsync("/path/to/file.jpg");
    expect(result?.Software).toBe("12");
  });

  test("passes correct args to exiftool including file path", async () => {
    const exifJson = JSON.stringify([{}]);
    mockRun.mockResolvedValueOnce({
      exitCode: 0,
      stderr: "",
      stdout: exifJson,
    });

    await readExifDataAsync("/some/image.jpg");

    const [command, args] = mockRun.mock.calls[0] ?? [];
    invariant(command);
    invariant(args);

    expect(command).toBe("exiftool");
    expect(args).toContain("-json");
    expect(args[args.length - 1]).toBe("/some/image.jpg");
  });

  test("throws when JSON parsing fails", async () => {
    mockRun.mockResolvedValueOnce({
      exitCode: 0,
      stderr: "",
      stdout: "not-json",
    });
    await expect(readExifDataAsync("/path/to/file.jpg")).rejects.toThrow(
      "Unable to read EXIF data from /path/to/file.jpg",
    );
  });

  test("throws when parsed JSON does not match schema", async () => {
    mockRun.mockResolvedValueOnce({
      exitCode: 0,
      stderr: "",
      stdout: JSON.stringify([
        {
          // eslint-disable-next-line @typescript-eslint/naming-convention
          DateTimeOriginal: 12345,
        },
      ]),
    });
    await expect(readExifDataAsync("/path/to/file.jpg")).rejects.toThrow(
      "Unable to read EXIF data from /path/to/file.jpg",
    );
  });
});

describe("writeExifDataAsync", () => {
  beforeEach(() => {
    mockRun.mockReset();
  });

  test("returns true when exiftool exits zero", async () => {
    mockRun.mockResolvedValueOnce({ exitCode: 0, stderr: "", stdout: "" });
    expect(
      await writeExifDataAsync("/path/to/file.jpg", {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        Software: "MyApp",
      }),
    ).toBe(true);
  });

  test("returns false when exiftool exits non-zero", async () => {
    mockRun.mockResolvedValueOnce({ exitCode: 1, stderr: "error", stdout: "" });
    expect(
      await writeExifDataAsync("/path/to/file.jpg", {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        Software: "MyApp",
      }),
    ).toBe(false);
  });

  test("passes correct args including overwrite flag and file path", async () => {
    mockRun.mockResolvedValueOnce({ exitCode: 0, stderr: "", stdout: "" });
    await writeExifDataAsync("/some/image.jpg", {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      Software: "MyApp",
    });

    const [command, args] = mockRun.mock.calls[0] ?? [];
    invariant(command);
    invariant(args);

    expect(command).toBe("exiftool");
    expect(args).toContain("-overwrite_original_in_place");
    expect(args[args.length - 1]).toBe("/some/image.jpg");
  });

  test("passes scalar field as key=value arg", async () => {
    mockRun.mockResolvedValueOnce({ exitCode: 0, stderr: "", stdout: "" });
    await writeExifDataAsync("/img.jpg", {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      DateTimeOriginal: "2024:01:15 10:30:00",
    });

    const [, args] = mockRun.mock.calls[0] ?? [];
    expect(args).toContain("-DateTimeOriginal=2024:01:15 10:30:00");
  });

  test("passes array field as multiple key=value args", async () => {
    mockRun.mockResolvedValueOnce({ exitCode: 0, stderr: "", stdout: "" });
    await writeExifDataAsync("/img.jpg", {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      Subject: ["tag1", "tag2"],
    });

    const [, args] = mockRun.mock.calls[0] ?? [];
    expect(args).toContain("-Subject=tag1");
    expect(args).toContain("-Subject=tag2");
  });

  test("skips undefined fields", async () => {
    mockRun.mockResolvedValueOnce({ exitCode: 0, stderr: "", stdout: "" });
    await writeExifDataAsync("/img.jpg", {
      /* eslint-disable @typescript-eslint/naming-convention */
      DateTimeOriginal: undefined,
      Software: "MyApp",
      /* eslint-enable @typescript-eslint/naming-convention */
    });

    const [, args] = mockRun.mock.calls[0] ?? [];
    invariant(args);

    expect(args.some((a) => a.startsWith("-DateTimeOriginal"))).toBe(false);
    expect(args).toContain("-Software=MyApp");
  });
});

import { describe, expect, test, vi } from "vitest";
import { mockPartialAsCompleteObject } from "../__tests__/utilities";
import { MockGooglePhotosTakeoutImageMetadata } from "./__tests__/mocks";
import {
  cmpGoogleTakeoutFileNameInfo,
  generateExifData,
  getFileNameInfo,
  getFileNameMaxLength,
  hasExactFileNameMatchAsync,
} from "./helpers";
import {
  type GooglePhotosTakeoutMetadata,
  googlePhotosTakeoutMetadataSchema,
} from "./models";

const mockExistsAsync = vi
  .fn<(f: string) => Promise<boolean>>()
  .mockResolvedValue(true);

vi.mock("../utility/fs", () => ({
  existsAsync: (f: string) => mockExistsAsync(f),
}));

describe("cmpGoogleTakeoutFileNameInfo", () => {
  test("sorts a complex list correctly", () => {
    const inputNames = [
      "2000_November_My_Event,_Second_Event,_And_More.json",
      "2000_September_Zoo_0007_a.jpg.json",
      "2000_November_My_Event,_Second_Event,_And_More_(1).jpg",
      "2000_September_Zoo_0006_a.jpg.json",
      "2000_November_My_Event,_Second_Event,_And_More_(2).jpg",
      "2000_November_My_Event,_Second_Event,_And_More_.jpg",
      "2000_September_Zoo_0005_a.jpg",
      "2000_September_Zoo_0004_a.jpg",
      "2000_September_Zoo_0002_a.jpg.json",
      "2000_September_Zoo_0005_a.jpg.json",
      "abc-edited.jpg",
      "2000_September_Zoo_0001_a.jpg.json",
      "2000_September_Zoo_0003_a.jpg",
      "2000_November_My_Event,_Second_Event,_And_More_(3).jpg",
      "2000_September_Zoo_0007_a.jpg",
      "2000_September_Zoo_0003_a.jpg.json",
      "2000_November_My_Event,_Second_Event,_And_More(2).json",
      "2000_September_Zoo_0002_a.jpg",
      "2000_September_Zoo_0006_a.jpg",
      "2000_September_Zoo_0004_a.jpg.json",
      "abc.jpg",
      "2000_September_Zoo_0001_a.jpg",
      "2000_November_My_Event,_Second_Event,_And_More(1).json",
    ];

    const input = inputNames.map((i) => getFileNameInfo(i));
    const editedFileNames = new Set([
      "2000_November_My_Event,_Second_Event,_And_More_(2).jpg",
      "abc-edited.jpg",
    ]);

    const expected = [
      "2000_November_My_Event,_Second_Event,_And_More_.jpg",
      "2000_November_My_Event,_Second_Event,_And_More_(1).jpg",
      "2000_November_My_Event,_Second_Event,_And_More_(2).jpg",
      "2000_November_My_Event,_Second_Event,_And_More_(3).jpg",
      "2000_November_My_Event,_Second_Event,_And_More.json",
      "2000_November_My_Event,_Second_Event,_And_More(1).json",
      "2000_November_My_Event,_Second_Event,_And_More(2).json",
      "2000_September_Zoo_0001_a.jpg",
      "2000_September_Zoo_0001_a.jpg.json",
      "2000_September_Zoo_0002_a.jpg",
      "2000_September_Zoo_0002_a.jpg.json",
      "2000_September_Zoo_0003_a.jpg",
      "2000_September_Zoo_0003_a.jpg.json",
      "2000_September_Zoo_0004_a.jpg",
      "2000_September_Zoo_0004_a.jpg.json",
      "2000_September_Zoo_0005_a.jpg",
      "2000_September_Zoo_0005_a.jpg.json",
      "2000_September_Zoo_0006_a.jpg",
      "2000_September_Zoo_0006_a.jpg.json",
      "2000_September_Zoo_0007_a.jpg",
      "2000_September_Zoo_0007_a.jpg.json",
      "abc.jpg",
      "abc-edited.jpg",
    ];

    input.sort((a, b) => cmpGoogleTakeoutFileNameInfo(a, b, editedFileNames));

    expect(input.map((value): string => value.fileName)).toStrictEqual(
      expected,
    );
  });
});

describe("getFileNameInfo", () => {
  test.each<[string, string, string, string | undefined, number | undefined]>([
    ["file1.jpg", "file1", ".jpg", undefined, undefined],
    ["file1-edited.jpg", "file1", ".jpg", "-edited", undefined],
    ["file1-e.jpg", "file1-e", ".jpg", undefined, undefined],
    [
      "very-long-file-name-from-metadata-longer-than-47-thanks.jpg",
      "very-long-file-name-from-metadata-longer-than-4",
      ".jpg",
      undefined,
      undefined,
    ],
    [
      "45-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz-e.png",
      "45-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
      ".png",
      "-e",
      undefined,
    ],
    [
      "46-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz-.mp4",
      "46-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
      ".mp4",
      "-",
      undefined,
    ],
    [
      "46-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz(1).jpg",
      "46-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz(", // '(' included here since there's no ordinal.
      ".jpg",
      undefined,
      undefined, // No ordinal since 46 + 3 < 50 (max).
    ],
    [
      "46-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz(1).jpeg",
      "46-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
      ".jpeg",
      undefined,
      1, // Ordinal since 46 + 4 not < 50 (max).
    ],
    [
      "47-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz(2).jpg",
      "47-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
      ".jpg",
      undefined,
      2, // Ordinal since 47 + 3 not < 50 (max).
    ],
  ])("gets the correct prefix for '%s'", (input, expectedPrefix, expectedExtension, expectedEdited, expectedOrdinal) => {
    const result = getFileNameInfo(input);

    expect(result.extension).toBe(expectedExtension);
    expect(result.editedSuffix).toBe(expectedEdited);
    expect(result.prefix).toBe(expectedPrefix);
    expect(result.suffixOrdinal).toBe(expectedOrdinal);
  });
});

describe("generateExifData", () => {
  const mockFileNameInfo = getFileNameInfo("Not_A_Real_Image.jpg");
  const mockMediaFile = {
    directoryPath: "",
    fileNameInfo: mockFileNameInfo,
    isEdited: false,
  };
  const mockTimeZone = "America/Los_Angeles";

  test("sets GPSLatitude and GPSLongitude to undefined when geoData and geoDataExif are both 0,0", () => {
    const data = googlePhotosTakeoutMetadataSchema.parse(
      JSON.parse(MockGooglePhotosTakeoutImageMetadata),
    );
    const fileGroup = {
      metadata: {
        data,
        directoryPath: "",
        fileNameInfo: mockFileNameInfo,
        hasExactFileNameMatch: true,
      },
      originalMedia: mockMediaFile,
    };

    const result = generateExifData(fileGroup, mockTimeZone);

    expect(result.GPSLatitude).toBeUndefined();
    expect(result.GPSLongitude).toBeUndefined();
  });

  // Timestamps and their expected America/Los_Angeles offsets:
  //   1673740800 = Jan 15, 2023 00:00 UTC → PST (UTC-8)  → "-08:00"
  //   1688428800 = Jul 4,  2023 00:00 UTC → PDT (UTC-7)  → "-07:00"
  test.each<
    [string, string | undefined, string, string, string, string, string]
  >([
    [
      "uses photoLastModifiedTime for offset when present",
      "1673740800", // Jan 15, 2023 → PST "-08:00"
      "1688428800", // Jul 4,  2023 → PDT "-07:00"
      "1688428800", // Jul 4,  2023 → PDT "-07:00"
      "-08:00", // OffsetTime    = photoLastModified (PST)
      "-07:00", // OffsetTimeDigitized = creation (PDT)
      "-07:00", // OffsetTimeOriginal  = photoTaken (PDT)
    ],
    [
      "falls back to creationTime for offset when photoLastModifiedTime is absent",
      undefined,
      "1688428800", // Jul 4,  2023 → PDT "-07:00"
      "1673740800", // Jan 15, 2023 → PST "-08:00"
      "-07:00", // OffsetTime    = creation (PDT)
      "-07:00", // OffsetTimeDigitized = creation (PDT)
      "-08:00", // OffsetTimeOriginal  = photoTaken (PST)
    ],
  ])("Offset fields: %s", (_, photoLastModifiedTimestamp, creationTimestamp, photoTakenTimestamp, expectedOffset, expectedOffsetDigitized, expectedOffsetOriginal) => {
    const baseMetadata = googlePhotosTakeoutMetadataSchema.parse(
      JSON.parse(MockGooglePhotosTakeoutImageMetadata),
    );
    const data = {
      ...baseMetadata,
      creationTime: { formatted: "", timestamp: creationTimestamp },
      photoLastModifiedTime: photoLastModifiedTimestamp
        ? { formatted: "", timestamp: photoLastModifiedTimestamp }
        : undefined,
      photoTakenTime: { formatted: "", timestamp: photoTakenTimestamp },
    };
    const fileGroup = {
      metadata: {
        data,
        directoryPath: "",
        fileNameInfo: mockFileNameInfo,
        hasExactFileNameMatch: true,
      },
      originalMedia: mockMediaFile,
    };

    const result = generateExifData(fileGroup, mockTimeZone);

    expect(result.OffsetTime).toBe(expectedOffset);
    expect(result.OffsetTimeDigitized).toBe(expectedOffsetDigitized);
    expect(result.OffsetTimeOriginal).toBe(expectedOffsetOriginal);
  });

  test("passes through non-zero geoDataExif coordinates", () => {
    const data = {
      ...googlePhotosTakeoutMetadataSchema.parse(
        JSON.parse(MockGooglePhotosTakeoutImageMetadata),
      ),
      geoDataExif: {
        altitude: 0,
        latitude: 46.8,
        latitudeSpan: 0,
        longitude: -121.7,
        longitudeSpan: 0,
      },
    };
    const fileGroup = {
      metadata: {
        data,
        directoryPath: "",
        fileNameInfo: mockFileNameInfo,
        hasExactFileNameMatch: true,
      },
      originalMedia: mockMediaFile,
    };

    const result = generateExifData(fileGroup, mockTimeZone);

    expect(result.GPSLatitude).toBe(46.8);
    expect(result.GPSLongitude).toBe(-121.7);
  });
});

describe("getFileNameMaxLength", () => {
  test.each<[string, number]>([
    // full file names — extension extracted via lastIndexOf(".")
    ["photo.jpg", 47], // "jpg" = 3 chars → 50 - 3 = 47
    ["photo.json", 46], // "json" = 4 chars → 50 - 4 = 46
    ["photo.jpeg", 46], // "jpeg" = 4 chars → 50 - 4 = 46
    ["photo.png", 47], // "png"  = 3 chars → 50 - 3 = 47
    ["photo.heic", 46], // "heic" = 4 chars → 50 - 4 = 46
    ["a.mp4", 47], // "mp4"  = 3 chars → 50 - 3 = 47
    // bare extensions (no leading dot)
    ["jpg", 47],
    ["json", 46],
    // extensions with leading dot
    [".jpg", 47],
    [".json", 46],
    // empty string — extension.length is 0 → 50 - 0 = 50
    ["", 50],
  ])("'%s' returns %i", (input, expected) => {
    expect(getFileNameMaxLength(input)).toBe(expected);
  });
});

describe("hasExactFileNameMatchAsync", () => {
  test.each<[string, boolean, boolean]>([
    // Characters well below the max length must be permitted, unless they don't exist.
    ["photo.jpg", true, true],
    ["photo.jpg", false, false],
    ["photo.jpeg", true, true],
    ["photo.jpeg", false, false],

    // Characters just below the max length must be permitted, unless they don't exist.
    [`${"a".repeat(42)}-45.jpeg`, true, true],
    [`${"a".repeat(42)}-45.jpeg`, false, false],
    [`${"a".repeat(43)}-46.jpg`, true, true],
    [`${"a".repeat(43)}-46.jpg`, false, false],

    // Characters at the max length must not be permitted.
    [`${"a".repeat(43)}-46.jpeg`, true, false],
    [`${"a".repeat(43)}-46.jpeg`, false, false],
    [`${"a".repeat(44)}-47.jpg`, true, false],
    [`${"a".repeat(44)}-47.jpg`, false, false],

    // Characters beyond the max length must not be permitted.
    [`${"a".repeat(44)}-47.jpeg`, true, false],
    [`${"a".repeat(44)}-47.jpeg`, false, false],
    [`${"a".repeat(57)}-60.jpeg`, true, false],
    [`${"a".repeat(57)}-60.jpeg`, false, false],
  ])("'%s' where exists=%s returns %s", async (input, fileExists, expected) => {
    mockExistsAsync.mockResolvedValueOnce(fileExists);

    const metadata = mockPartialAsCompleteObject<GooglePhotosTakeoutMetadata>({
      title: input,
    });

    expect(await hasExactFileNameMatchAsync(input, metadata)).toBe(expected);
  });
});

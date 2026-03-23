import { describe, expect, test } from "vitest";
import { MockGooglePhotosTakeoutImageMetadata } from "./__tests__/mocks";
import {
  cmpGoogleTakeoutFileNameInfo,
  generateExifData,
  getFileNameInfo,
  getFileNameMaxLength,
} from "./helpers";
import { googlePhotosTakeoutMetadataSchema } from "./models";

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
      "46-char-file-zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz",
      ".jpg",
      undefined,
      1,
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
  const mockMediaFile = { fileNameInfo: mockFileNameInfo, isEdited: false };

  test("sets GPSLatitude and GPSLongitude to undefined when geoData and geoDataExif are both 0,0", () => {
    const data = googlePhotosTakeoutMetadataSchema.parse(
      JSON.parse(MockGooglePhotosTakeoutImageMetadata),
    );
    const fileGroup = {
      metadata: { data, fileNameInfo: mockFileNameInfo },
      originalMedia: mockMediaFile,
    };

    const result = generateExifData(fileGroup);

    expect(result.GPSLatitude).toBeUndefined();
    expect(result.GPSLongitude).toBeUndefined();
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
      metadata: { data, fileNameInfo: mockFileNameInfo },
      originalMedia: mockMediaFile,
    };

    const result = generateExifData(fileGroup);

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

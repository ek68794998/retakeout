import path from "node:path";
import { describe, expect, test } from "vitest";
import type { GoogleTakeoutFileGroup } from "./models";
import { readTakeoutFolderAsync } from "./readers";

const extractFileName = (
  group: GoogleTakeoutFileGroup | undefined,
  from: keyof GoogleTakeoutFileGroup,
): string => group?.[from]?.fileNameInfo.fileName ?? "";

describe("readTakeoutFolderAsync", () => {
  test("handles scenario 1: 10 icon files with similar names", async () => {
    const filePath = path.join(__dirname, "__tests__", "testCase_xmas");

    const { albumMetadata, fileGroups, warnings } =
      await readTakeoutFolderAsync(filePath, "byOrder");

    expect(warnings).toEqual([]); // Use toEqual so it prints out any failures.

    expect(albumMetadata?.title).toBe("TEST ICONS");
    expect(fileGroups).toHaveLength(10);

    expect(extractFileName(fileGroups[0], "originalMedia")).toBe(
      "_234567890_234567890_234567890_2345.png",
    );
    expect(fileGroups[0]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[0], "metadata")).toBe(
      "_234567890_234567890_234567890_2345.png.supple.json",
    );

    expect(extractFileName(fileGroups[1], "originalMedia")).toBe(
      "_234567890_234567890_234567890_23456789.png",
    );
    expect(fileGroups[1]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[1], "metadata")).toBe(
      "_234567890_234567890_234567890_23456789.png.su.json",
    );

    expect(extractFileName(fileGroups[2], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_2.png",
    );
    expect(fileGroups[2]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[2], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_2.png.json",
    );

    expect(extractFileName(fileGroups[3], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_2345.png",
    );
    expect(fileGroups[3]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[3], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_2345..json",
    );

    expect(extractFileName(fileGroups[4], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_23456.png",
    );
    expect(fileGroups[4]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[4], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_23456.json",
    );

    expect(extractFileName(fileGroups[5], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_234567.png",
    );
    expect(fileGroups[5]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[5], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_23456(1).json",
    );

    expect(extractFileName(fileGroups[6], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_234567(1).png",
    );
    expect(fileGroups[6]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[6], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_23456(2).json",
    );

    expect(extractFileName(fileGroups[7], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_234567(2).png",
    );
    expect(fileGroups[7]?.editedMedia).toBeUndefined();
    expect(extractFileName(fileGroups[7], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_23456(3).json",
    );

    expect(extractFileName(fileGroups[8], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_234567(3).png",
    );
    expect(extractFileName(fileGroups[8], "editedMedia")).toBe(
      "_234567890_234567890_234567890_234567890_234567(4).png",
    );
    expect(extractFileName(fileGroups[8], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_23456(4).json",
    );

    expect(extractFileName(fileGroups[9], "originalMedia")).toBe(
      "_234567890_234567890_234567890_234567890_234567(5).png",
    );
    expect(extractFileName(fileGroups[9], "editedMedia")).toBe(
      "_234567890_234567890_234567890_234567890_234567(6).png",
    );
    expect(extractFileName(fileGroups[9], "metadata")).toBe(
      "_234567890_234567890_234567890_234567890_23456(5).json",
    );
  });

  test("handles scenario 2: 5 individual pixels with very long names", async () => {
    const filePath = path.join(__dirname, "__tests__", "testCase_pixels");

    const { albumMetadata, fileGroups, warnings } =
      await readTakeoutFolderAsync(filePath, "byName");

    expect(warnings).toEqual([]); // Use toEqual so it prints out any failures.

    expect(albumMetadata?.title).toBe("TEST PIXELS");
    expect(fileGroups).toHaveLength(5);

    expect({
      ...fileGroups[0],
      metadata: extractFileName(fileGroups[0], "metadata"),
      originalMedia: extractFileName(fileGroups[0], "originalMedia"),
    }).toEqual({
      editedMedia: undefined,
      metadata: "_234567890_234567890_234567890_234567890_23456.json",
      originalMedia:
        "_234567890_234567890_234567890_234567890_234567890_2_0004_a.png",
    });

    expect({
      ...fileGroups[1],
      metadata: extractFileName(fileGroups[1], "metadata"),
      originalMedia: extractFileName(fileGroups[1], "originalMedia"),
    }).toEqual({
      editedMedia: undefined,
      metadata: "_234567890_234567890_234567890_234567890_23456(1).json",
      originalMedia:
        "_234567890_234567890_234567890_234567890_234567890_2_0005_a.png",
    });

    expect({
      ...fileGroups[2],
      metadata: extractFileName(fileGroups[2], "metadata"),
      originalMedia: extractFileName(fileGroups[2], "originalMedia"),
    }).toEqual({
      editedMedia: undefined,
      metadata: "_234567890_234567890_234567890_234567890_23456(2).json",
      originalMedia:
        "_234567890_234567890_234567890_234567890_234567890_2_0006_a.png",
    });

    expect({
      ...fileGroups[3],
      metadata: extractFileName(fileGroups[3], "metadata"),
      originalMedia: extractFileName(fileGroups[3], "originalMedia"),
    }).toEqual({
      editedMedia: undefined,
      metadata: "_234567890_234567890_234567890_234567890_23456(3).json",
      originalMedia:
        "_234567890_234567890_234567890_234567890_234567890_2_0007_a.png",
    });

    expect({
      ...fileGroups[4],
      metadata: extractFileName(fileGroups[4], "metadata"),
      originalMedia: extractFileName(fileGroups[4], "originalMedia"),
    }).toEqual({
      editedMedia: undefined,
      metadata: "_234567890_234567890_234567890_234567890_23456(4).json",
      originalMedia:
        "_234567890_234567890_234567890_234567890_234567890_2_0001_a.png",
    });
  });
});

import { describe, expect, test } from "vitest";
import { isSupportedMediaFile } from "./helpers";

describe("isSupportedMediaFile", () => {
  test.each<[string, boolean]>([
    // Supported types (lowercase)
    ["photo.jpg", true],
    ["photo.jpeg", true],
    ["photo.heif", true],
    ["photo.heic", true],
    ["photo.png", true],
    ["photo.gif", true],
    ["photo.webp", true],
    ["video.mp4", true],
    ["video.mov", true],
    ["video.avi", true],
    ["video.mkv", true],
    ["raw.dng", true],
    ["raw.cr2", true],
    ["raw.nef", true],
    ["raw.arw", true],
    // Supported types (uppercase)
    ["photo.JPEG", true],
    ["photo.PNG", true],
    ["video.MP4", true],
    ["raw.DNG", true],
    // Supported types (mixed case)
    ["photo.Jpeg", true],
    ["video.Mov", true],
    // Unsupported types
    ["document.pdf", false],
    ["archive.zip", false],
    ["text.txt", false],
    ["no-extension", false],
    // Paths with directories
    ["/some/path/photo.jpeg", true],
    ["/some/path/document.pdf", false],
  ])("%s → %s", (filePath, expected) => {
    expect(isSupportedMediaFile(filePath)).toBe(expected);
  });
});

import { DateTime } from "luxon";
import { describe, expect, test } from "vitest";
import { formatExifDateTime, formatExifOffset } from "./exif";

describe("exif", () => {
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
});

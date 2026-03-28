import { describe, expect, test } from "vitest";
import {
  MockGooglePhotosTakeoutAlbumMetadata,
  MockGooglePhotosTakeoutImageMetadata,
} from "./__tests__/mocks";
import {
  googlePhotosTakeoutAlbumMetadataSchema,
  googlePhotosTakeoutMetadataSchema,
} from "./models";

describe("googlePhotosTakeoutAlbumMetadataSchema", () => {
  test("should validate a minimal valid album metadata object", () => {
    const metadata: unknown = { title: "Christmas 2000" };
    expect(googlePhotosTakeoutAlbumMetadataSchema.parse(metadata)).toBeTruthy();
  });

  test("should validate a valid album metadata object", () => {
    const metadata: unknown = JSON.parse(MockGooglePhotosTakeoutAlbumMetadata);
    expect(googlePhotosTakeoutAlbumMetadataSchema.parse(metadata)).toBeTruthy();
  });
});

describe("googlePhotosTakeoutMetadataSchema", () => {
  test("should validate a valid media metadata object", () => {
    const metadata: unknown = JSON.parse(MockGooglePhotosTakeoutImageMetadata);
    expect(googlePhotosTakeoutMetadataSchema.parse(metadata)).toBeTruthy();
  });
});

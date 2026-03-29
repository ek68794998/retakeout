import { z } from "zod";

/* ---------- Models used when processing Google Photos Takeout folders ---------- */

export type FirstMatchLogic = "byName" | "byOrder";

export interface GoogleTakeoutMediaFile {
  directoryPath: string;
  fileNameInfo: GoogleTakeoutFileNameInfo;
  isEdited: boolean;
}

export interface GoogleTakeoutMetadataFile {
  data: GooglePhotosTakeoutMetadata;
  directoryPath: string;
  fileNameInfo: GoogleTakeoutFileNameInfo;
  hasExactFileNameMatch: boolean;
}

export interface GoogleTakeoutFileGroup {
  editedMedia?: GoogleTakeoutMediaFile;
  metadata: GoogleTakeoutMetadataFile;
  originalMedia: GoogleTakeoutMediaFile;
}

export interface GoogleTakeoutFolder {
  albumMetadata: GooglePhotosTakeoutAlbumMetadata | undefined;
  fileGroups: GoogleTakeoutFileGroup[];
  warnings: string[];
}

export interface GoogleTakeoutFileNameInfo {
  editedSuffix?: string;
  extension: string;
  fileName: string;
  prefix: string;
  suffixOrdinal?: number;
}

export interface GoogleTakeoutPhotoFileNameInfo
  extends GoogleTakeoutFileNameInfo {
  parentFile: string | undefined;
}

export interface GooglePhotosTakeoutData {
  images: GooglePhotosTakeoutImage[];
}

export interface GooglePhotosTakeoutImage {
  additionalMetadata?: GooglePhotosTakeoutMetadata;
  albumTitles: string[];
  editedFilePath: string | undefined;
  originalFilePath: string;
}

/* ---------- Models used by Google Photos Takeout files ---------- */

export const googlePhotosGeoDataSchema = z.object({
  altitude: z.number(),
  latitude: z.number(),
  latitudeSpan: z.number(),
  longitude: z.number(),
  longitudeSpan: z.number(),
});

export type GooglePhotosGeoData = z.infer<typeof googlePhotosGeoDataSchema>;

export const googlePhotosDateTimeSchema = z.object({
  formatted: z.string(), // e.g., "Nov 2, 2020, 9:23:21 PM UTC"; may use non-breaking spaces
  timestamp: z.string(), // Number but in string format.
});

export type GooglePhotosDateTime = z.infer<typeof googlePhotosDateTimeSchema>;

const googlePhotosOriginSchema = z.object({
  mobileUpload: z.record(z.string(), z.unknown()).optional(),
  webUpload: z.record(z.string(), z.unknown()).optional(),
});

export type GooglePhotosOrigin = z.infer<typeof googlePhotosOriginSchema>;

const googlePhotosPersonSchema = z.object({
  name: z.string(),
});

export type GooglePhotosPerson = z.infer<typeof googlePhotosPersonSchema>;

export const googlePhotosTakeoutAlbumMetadataSchema = z.object({
  access: z.string().optional(), // Known values: "", "protected"
  date: googlePhotosDateTimeSchema.optional(),
  description: z.string().optional(),
  geoData: googlePhotosGeoDataSchema.optional(),
  location: z.string().optional(),
  title: z.string().min(1),
});

export type GooglePhotosTakeoutAlbumMetadata = z.infer<
  typeof googlePhotosTakeoutAlbumMetadataSchema
>;

export const googlePhotosTakeoutMetadataSchema = z.object({
  creationTime: googlePhotosDateTimeSchema,
  description: z.string(),
  geoData: googlePhotosGeoDataSchema,
  geoDataExif: googlePhotosGeoDataSchema.optional(),
  googlePhotosOrigin: googlePhotosOriginSchema.optional(),
  imageViews: z.string(), // Number but in string format.
  people: z.array(googlePhotosPersonSchema).optional(),
  photoLastModifiedTime: googlePhotosDateTimeSchema.optional(),
  photoTakenTime: googlePhotosDateTimeSchema,
  title: z.string(),
  url: z.string(),
});

export type GooglePhotosTakeoutMetadata = z.infer<
  typeof googlePhotosTakeoutMetadataSchema
>;

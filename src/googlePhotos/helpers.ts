import { join as joinPath, parse as parsePath } from "node:path";
import { DateTime } from "luxon";
import {
  type ExifData,
  formatExifDateTime,
  formatExifOffset,
  readExifDataAsync,
} from "../utility/exif";
import { existsAsync } from "../utility/fs";
import { invariant } from "../utility/invariant";
import type {
  GooglePhotosGeoData,
  GooglePhotosTakeoutMetadata,
  GoogleTakeoutFileGroup,
  GoogleTakeoutFileNameInfo,
} from "./models";

export const EditedTag = "-edited";

const duplicateFileNameMatcher = /(.+)(\(([1-9][0-9]*)\))$/;
const geoEpsilon = 1e-9;

export const cmpGoogleTakeoutFileNameInfo = (
  a: GoogleTakeoutFileNameInfo,
  b: GoogleTakeoutFileNameInfo,
  editedFileNames: Set<string>,
): number => {
  if (a.prefix === b.prefix) {
    const isAEdited = editedFileNames.has(a.fileName);
    const isBEdited = editedFileNames.has(b.fileName);

    if (!a.suffixOrdinal && !b.suffixOrdinal) {
      if (isAEdited && !isBEdited) {
        return 1;
      }

      if (!isAEdited && isBEdited) {
        return -1;
      }
    }

    return (a.suffixOrdinal || 0) - (b.suffixOrdinal || 0);
  }

  return a.fileName.localeCompare(b.fileName);
};

const getExifDatetimeFromTakeoutMetadata = (
  timestamp: string | undefined,
  timeZone: string,
): DateTime | undefined => {
  if (!timestamp) {
    return undefined;
  }

  const parsedTimestamp = Number.parseInt(timestamp, 10);
  return DateTime.fromSeconds(parsedTimestamp, { zone: timeZone });
};

export const generateExifData = (
  fileGroup: GoogleTakeoutFileGroup,
  timeZone: string,
): ExifData => {
  const {
    metadata: { data },
  } = fileGroup;

  const {
    creationTime: creation,
    description,
    geoData,
    geoDataExif,
    people,
    photoLastModifiedTime: photoLastModified,
    photoTakenTime: photoTaken,
  } = data;

  const creationTime = getExifDatetimeFromTakeoutMetadata(
    creation.timestamp,
    timeZone,
  );
  const photoLastModifiedTime = getExifDatetimeFromTakeoutMetadata(
    photoLastModified?.timestamp,
    timeZone,
  );
  const photoTakenTime = getExifDatetimeFromTakeoutMetadata(
    photoTaken.timestamp,
    timeZone,
  );

  const dateTimeToUse = photoLastModifiedTime ?? creationTime;
  const dateTimeDigitizedToUse = creationTime;
  const dateTimeOriginalToUse = photoTakenTime;

  const geoDataToUse = resolveGeoData(geoData, geoDataExif);

  return {
    /* eslint-disable @typescript-eslint/naming-convention */
    DateTime: dateTimeToUse && formatExifDateTime(dateTimeToUse),
    DateTimeDigitized:
      dateTimeDigitizedToUse && formatExifDateTime(dateTimeDigitizedToUse),
    DateTimeOriginal:
      dateTimeOriginalToUse && formatExifDateTime(dateTimeOriginalToUse),
    GPSLatitude: geoDataToUse?.latitude,
    GPSLongitude: geoDataToUse?.longitude,
    ImageDescription: description,
    OffsetTime: dateTimeToUse && formatExifOffset(dateTimeToUse.offset),
    OffsetTimeDigitized:
      dateTimeDigitizedToUse && formatExifOffset(dateTimeDigitizedToUse.offset),
    OffsetTimeOriginal:
      dateTimeOriginalToUse && formatExifOffset(dateTimeOriginalToUse.offset),
    Subject: people?.map((p) => p.name),
    /* eslint-enable @typescript-eslint/naming-convention */
  };
};

export const getFileNameInfo = (
  fileName: string,
): GoogleTakeoutFileNameInfo => {
  const fileNameParts = parsePath(fileName);
  const fileNameRoot = fileNameParts.name;
  const fileExtension = fileNameParts.ext;

  const maxFileNameLength = getFileNameMaxLength(fileExtension);
  const duplicateMatch = duplicateFileNameMatcher.exec(fileNameRoot);

  if (duplicateMatch) {
    const [_, duplicatePrefix, _suffixWrapper, duplicateSuffix] =
      duplicateMatch;
    invariant(duplicatePrefix);
    invariant(duplicateSuffix);

    const effectiveMaxFileNameLength = duplicatePrefix.length;

    if (effectiveMaxFileNameLength >= maxFileNameLength) {
      return {
        extension: fileExtension,
        fileName,
        prefix: duplicatePrefix,
        suffixOrdinal: Number.parseInt(duplicateSuffix, 10),
      };
    }
  }

  if (fileNameParts.name.length < maxFileNameLength) {
    const [editedPart, prefixPart] = fileNameParts.name.endsWith(EditedTag)
      ? [
          EditedTag,
          fileNameParts.name.substring(
            0,
            fileNameParts.name.length - EditedTag.length,
          ),
        ]
      : [undefined, fileNameParts.name];

    return {
      ...(editedPart ? { editedSuffix: editedPart } : {}),
      extension: fileExtension,
      fileName,
      prefix: prefixPart,
    };
  }

  let prefix = fileNameParts.name.substring(0, maxFileNameLength);
  let editedSuffix: string | undefined;

  for (let i = EditedTag.length; i >= 1; i--) {
    const possibleEditedSuffix = EditedTag.substring(0, i);

    if (!fileNameParts.name.endsWith(possibleEditedSuffix)) {
      continue;
    }

    editedSuffix = possibleEditedSuffix;
    prefix = prefix.substring(0, prefix.length - possibleEditedSuffix.length);

    break;
  }

  return {
    ...(editedSuffix ? { editedSuffix } : {}),
    extension: fileExtension,
    fileName,
    prefix,
  };
};

export const getFileNameMaxLength = (fileNameOrExtension: string): number => {
  const dotIndex = fileNameOrExtension.lastIndexOf(".");
  const startIndex = dotIndex >= 0 ? dotIndex + 1 : 0;
  const extension = fileNameOrExtension.substring(startIndex);

  // It's 47 for .jpg files, 46 for .json files.
  return 50 - extension.length;
};

export const getIsPhotoEditedAsync = async (
  filePath: string,
): Promise<boolean> => {
  const exifData = await readExifDataAsync(filePath);
  const software = exifData?.Software;

  // Google Photos' editor uses Picasa as the Software field value.
  return software === "Picasa";
};

export const hasExactFileNameMatchAsync = async (
  containingDirectory: string,
  metadata: GooglePhotosTakeoutMetadata,
): Promise<boolean> => {
  const { ext: nameExt, name: nameRoot } = parsePath(metadata.title);
  const mediaFileMaxBaseLength = getFileNameMaxLength(nameExt);

  return (
    nameRoot.length < mediaFileMaxBaseLength &&
    (await existsAsync(joinPath(containingDirectory, metadata.title)))
  );
};

const resolveGeoData = (
  geoData: GooglePhotosGeoData,
  geoDataExif: GooglePhotosGeoData | undefined,
): GooglePhotosGeoData | undefined => {
  const raw = geoDataExif ?? geoData;
  return Math.abs(raw.latitude) > geoEpsilon ||
    Math.abs(raw.longitude) > geoEpsilon
    ? raw
    : undefined;
};

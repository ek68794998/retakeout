import { parse as parsePath } from "node:path";
import { DateTime } from "luxon";
import {
  type ExifData,
  formatExifDateTime,
  formatExifOffset,
  readExifDataAsync,
} from "../utility/exif";
import { invariant } from "../utility/invariant";
import type {
  GoogleTakeoutFileGroup,
  GoogleTakeoutFileNameInfo,
} from "./models";

export const EditedTag = "-edited";

const duplicateFileNameMatcher = /(.*)(\(([0-9]+)\))$/;
const timeZone = "America/Los_Angeles"; // TODO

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
): DateTime | undefined => {
  if (!timestamp) {
    return undefined;
  }

  const parsedTimestamp = Number.parseInt(timestamp, 10);
  return DateTime.fromSeconds(parsedTimestamp, { zone: timeZone });
};

export const generateExifData = (
  fileGroup: GoogleTakeoutFileGroup,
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

  const creationTime = getExifDatetimeFromTakeoutMetadata(creation.timestamp);
  const photoLastModifiedTime = getExifDatetimeFromTakeoutMetadata(
    photoLastModified?.timestamp,
  );
  const photoTakenTime = getExifDatetimeFromTakeoutMetadata(
    photoTaken.timestamp,
  );

  const dateTimeToUse = photoLastModifiedTime ?? creationTime;
  const dateTimeDigitizedToUse = creationTime;
  const dateTimeOriginalToUse = photoTakenTime;

  const geoDataToUse = geoDataExif ?? geoData;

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
    Offset: dateTimeToUse && formatExifOffset(dateTimeToUse.offset),
    OffsetDigitized:
      dateTimeDigitizedToUse && formatExifOffset(dateTimeDigitizedToUse.offset),
    OffsetOriginal:
      dateTimeOriginalToUse && formatExifOffset(dateTimeOriginalToUse.offset),
    Subject: people?.map((p) => p.name),
    /* eslint-enable @typescript-eslint/naming-convention */
  };
};

/*
export const getAlbumPhotoCollections = (
  files: AlbumPhotoFileInput[],
): AlbumPhotoCollections => {
  const collections: AlbumPhotoCollections = {};
  const editedFileNames = new Set<string>();
  const fileInfos: GoogleTakeoutFileNameInfo[] = [];
  const metadataFileNameToFileMap: Record<string, string> = {};

  for (const file of files) {
    fileInfos.push(getFileNameInfo(file.fileName));

    if (file.isEdited) {
      editedFileNames.add(file.fileName);
    }

    if (file.referencedFileName) {
      metadataFileNameToFileMap[file.fileName] = file.referencedFileName;
    }
  }

  sortGoogleTakeoutFileNameInfo(fileInfos, editedFileNames);

  let lastKnownParentPhotoFile: string | undefined;

  for (const fileInfo of fileInfos) {
    const { fileName } = fileInfo;

    if (fileName === AlbumMetadataFileName) {
      // Skip album metadata.
      continue;
    }

    const isEdited = editedFileNames.has(fileName);
    const isMetadataFile = fileName.endsWith(".json");

    const prefix =
      isMetadataFile && metadataFileNameToFileMap[fileName]
        ? getFileNameInfo(metadataFileNameToFileMap[fileName]).prefix
        : fileInfo.prefix;

    if (!collections[prefix]) {
      collections[prefix] = {
        metadata: [],
        photos: [],
      };
    }

    if (isMetadataFile) {
      collections[prefix].metadata.push({
        ...fileInfo,
        prefix,
      });

      continue;
    }

    let parentFile: string | undefined;

    if (isEdited) {
      parentFile = lastKnownParentPhotoFile;
    } else {
      lastKnownParentPhotoFile = fileName;
    }

    collections[prefix].photos.push({
      ...fileInfo,
      parentFile,
      prefix,
    });
  }

  return collections;
};

export const getCompressedFilePairs = (
  rows: AlbumPhotoMetadataPair[],
): typeof rows => {
  const result: typeof rows = [];
  const pendingFirst: AlbumPhotoMetadataRef[] = []; // rows where [0] is empty; store [1]
  const pendingSecond: AlbumPhotoRef[] = []; // rows where [1] is empty; store [0]

  for (const [a, b] of rows) {
    if (a && !b) {
      pendingSecond.push(a);
    } else if (b && !a) {
      pendingFirst.push(b);
    } else {
      result.push([a, b]);
    }
  }

  const pairCount = Math.min(pendingFirst.length, pendingSecond.length);

  for (let i = 0; i < pairCount; i++) {
    result.push([pendingSecond[i], pendingFirst[i]]);
  }

  for (let i = pairCount; i < pendingSecond.length; i++) {
    result.push([pendingSecond[i], null]);
  }

  for (let i = pairCount; i < pendingFirst.length; i++) {
    result.push([null, pendingFirst[i]]);
  }

  return result;
};
*/

export const getFileNameInfo = (
  fileName: string,
): GoogleTakeoutFileNameInfo => {
  const fileNameParts = parsePath(fileName);
  const fileNameRoot = fileNameParts.name;
  const fileExtension = fileNameParts.ext;

  const duplicateMatch = duplicateFileNameMatcher.exec(fileNameRoot);

  if (duplicateMatch) {
    const [_, duplicatePrefix, _suffixWrapper, duplicateSuffix] =
      duplicateMatch;
    invariant(duplicatePrefix);
    invariant(duplicateSuffix);

    return {
      extension: fileExtension,
      fileName,
      prefix: duplicatePrefix,
      suffixOrdinal: Number.parseInt(duplicateSuffix, 10),
    };
  }

  const maxFileNameLength = getFileNameMaxLength(fileExtension);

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
  return 50 - (extension.length || 0);
};

export const getIsPhotoEditedAsync = async (
  filePath: string,
): Promise<boolean> => {
  const exifData = await readExifDataAsync(filePath);
  const software = exifData?.Software;

  // Google Photos' editor uses Picasa as the Software field value.
  return software === "Picasa";
};

/*
export const sortFilePairs = (
  pairs: AlbumPhotoMetadataPair[],
  editedFileNames: Set<string>,
): void => {
  pairs.sort((pairA, pairB) => {
    const a = pairA[0]?.fileNameInfo;
    const b = pairB[0]?.fileNameInfo;

    if (!a) {
      return -1;
    }

    if (!b) {
      return 1;
    }

    return cmpGoogleTakeoutFileNameInfo(a, b, editedFileNames);
  });
};
*/

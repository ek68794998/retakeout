import { parse as parsePath } from "node:path";
import { getExifDataAsync } from "../utility/exif";
import { invariant } from "../utility/invariant";
import { AlbumMetadataFileName } from "./constants";
import {
  AlbumPhotoCollections,
  AlbumPhotoFileInput,
  GoogleTakeoutFileNameInfo,
} from "./models";

const duplicateFileNameMatcher = /(.*)(\(([0-9]+)\))$/;
const editedTag = "-edited";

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

export const getCompressedFileNamePairs = (
  rows: [string, string][],
): [string, string][] => {
  const result: [string, string][] = [];
  const pendingFirst: string[] = []; // rows where [0] is empty; store [1]
  const pendingSecond: string[] = []; // rows where [1] is empty; store [0]

  for (const [a, b] of rows) {
    if (a === "" && b !== "") {
      pendingFirst.push(b);
    } else if (b === "" && a !== "") {
      pendingSecond.push(a);
    } else {
      result.push([a, b]);
    }
  }

  const pairCount = Math.min(pendingFirst.length, pendingSecond.length);

  for (let i = 0; i < pairCount; i++) {
    result.push([pendingSecond[i], pendingFirst[i]]);
  }

  for (let i = pairCount; i < pendingSecond.length; i++) {
    result.push([pendingSecond[i], ""]);
  }

  for (let i = pairCount; i < pendingFirst.length; i++) {
    result.push(["", pendingFirst[i]]);
  }

  return result;
};

const getFileNameInfo = (fileName: string): GoogleTakeoutFileNameInfo => {
  const fileNameParts = parsePath(fileName);
  const fileNameRoot = fileNameParts.name;

  const duplicateMatch = duplicateFileNameMatcher.exec(fileNameRoot);

  if (duplicateMatch) {
    const [_, duplicatePrefix, _suffixWrapper, duplicateSuffix] =
      duplicateMatch;
    invariant(duplicatePrefix);
    invariant(duplicateSuffix);

    return {
      fileName,
      prefix: duplicatePrefix,
      suffixOrdinal: Number.parseInt(duplicateSuffix, 10),
    };
  }

  const maxFileNameLength = getFileNameMaxLength(fileNameParts.ext);

  if (fileNameParts.name.length < maxFileNameLength) {
    const [editedPart, prefixPart] = fileNameParts.name.endsWith(editedTag)
      ? [
          editedTag,
          fileNameParts.name.substring(
            0,
            fileNameParts.name.length - editedTag.length,
          ),
        ]
      : [undefined, fileNameParts.name];

    return {
      ...(editedPart ? { editedSuffix: editedPart } : {}),
      fileName,
      prefix: prefixPart,
    };
  }

  let prefix = fileNameParts.name.substring(0, maxFileNameLength);
  let editedSuffix: string | undefined;

  for (let i = editedTag.length; i >= 1; i--) {
    const possibleEditedSuffix = editedTag.substring(0, i);

    if (!fileNameParts.name.endsWith(possibleEditedSuffix)) {
      continue;
    }

    editedSuffix = possibleEditedSuffix;
    prefix = prefix.substring(0, prefix.length - possibleEditedSuffix.length);

    break;
  }

  return {
    ...(editedSuffix ? { editedSuffix } : {}),
    fileName,
    prefix,
  };
};

const getFileNameMaxLength = (fileNameOrExtension: string): number => {
  const dotIndex = fileNameOrExtension.lastIndexOf(".");
  const startIndex = dotIndex >= 0 ? dotIndex + 1 : 0;
  const extension = fileNameOrExtension.substring(startIndex);

  // It's 47 for .jpg files, 46 for .json files.
  return 50 - (extension.length || 0);
};

export const getIsPhotoEditedAsync = async (
  filePath: string,
): Promise<boolean> => {
  const exifData = await getExifDataAsync(filePath);
  const software = exifData?.Software;

  return software === "Picasa"; // Google Photos editing "software" name.
};

export const sortGoogleTakeoutFileNameInfo = (
  items: GoogleTakeoutFileNameInfo[],
  editedFileNames: Set<string>,
): void => {
  items.sort((a, b): number => {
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
  });
};

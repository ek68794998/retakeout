import { join as joinPath, parse as parsePath } from "node:path";
import { toError } from "../utility/error";
import { readDirAsync, readFileAsync } from "../utility/fs";
import { invariant } from "../utility/invariant";
import { formatNumber } from "../utility/number";
import { AlbumMetadataFileName, IgnoredExtensions } from "./constants";
import {
  cmpGoogleTakeoutFileNameInfo,
  getFileNameInfo,
  getFileNameMaxLength,
  getIsPhotoEditedAsync,
  hasExactFileNameMatchAsync,
} from "./helpers";
import {
  type FirstMatchLogic,
  type GoogleTakeoutFolder,
  type GoogleTakeoutMediaFile,
  type GoogleTakeoutMetadataFile,
  googlePhotosTakeoutAlbumMetadataSchema,
  googlePhotosTakeoutMetadataSchema,
} from "./models";

export const readTakeoutFolderAsync = async (
  folderPath: string,
  firstMatchLogic: FirstMatchLogic,
): Promise<GoogleTakeoutFolder> => {
  const result: GoogleTakeoutFolder = {
    albumMetadata: undefined,
    fileGroups: [],
    warnings: [],
  };

  const filesInFolder = await readDirAsync(folderPath);

  const mediaFiles: GoogleTakeoutMediaFile[] = [];
  const metadataFiles: GoogleTakeoutMetadataFile[] = [];
  const editedMediaFileSet = new Set<string>();

  for (const file of filesInFolder) {
    const fileNameInfo = getFileNameInfo(file);
    const filePath = joinPath(folderPath, file);

    if (IgnoredExtensions.has(fileNameInfo.extension)) {
      continue;
    }

    try {
      const isMediaFile = !file.endsWith(".json");

      if (isMediaFile) {
        const isEdited = await getIsPhotoEditedAsync(filePath);

        if (isEdited) {
          editedMediaFileSet.add(file);
        }

        mediaFiles.push({
          directoryPath: folderPath,
          fileNameInfo,
          isEdited,
        });

        continue;
      }

      const textContent = await readFileAsync(filePath, "utf8");
      const jsonContent: unknown = JSON.parse(textContent);

      if (file === AlbumMetadataFileName) {
        result.albumMetadata =
          googlePhotosTakeoutAlbumMetadataSchema.parse(jsonContent);
        continue;
      }

      const data = googlePhotosTakeoutMetadataSchema.parse(jsonContent);

      metadataFiles.push({
        data,
        directoryPath: folderPath,
        fileNameInfo,
        hasExactFileNameMatch: await hasExactFileNameMatchAsync(
          folderPath,
          data,
        ),
      });
    } catch (e) {
      throw toError(e, `Failed to read Takeout file '${filePath}'`);
    }
  }

  metadataFiles.sort((a, b) =>
    cmpGoogleTakeoutFileNameInfo(
      a.fileNameInfo,
      b.fileNameInfo,
      editedMediaFileSet,
    ),
  );

  mediaFiles.sort((a, b) =>
    cmpGoogleTakeoutFileNameInfo(
      a.fileNameInfo,
      b.fileNameInfo,
      editedMediaFileSet,
    ),
  );

  for (const metadataFile of metadataFiles) {
    const { data } = metadataFile;

    const mediaFilePreUploadName = data.title;
    const { ext: mediaFilePreUploadExt, name: mediaFilePreUploadPrefix } =
      parsePath(mediaFilePreUploadName);

    const mediaFilePreUploadMaxBaseLength = getFileNameMaxLength(
      mediaFilePreUploadName,
    );

    const mediaFilePreUploadTruncatedPrefix =
      mediaFilePreUploadPrefix.substring(0, mediaFilePreUploadMaxBaseLength);
    const mediaFileProvisionalName = `${mediaFilePreUploadTruncatedPrefix}${mediaFilePreUploadExt}`;

    let firstMediaFileIndex: number = -1;
    let secondMediaFileIndex: number = -1;

    // First, do strict by-name matching if that's the setting we're using.
    // If this doesn't find anything, we fall back to the by-order matching logic.
    if (firstMatchLogic === "byName") {
      for (let i = 0; i < mediaFiles.length; i++) {
        const mediaFile = mediaFiles[i];
        invariant(mediaFile);

        const isMatch =
          mediaFilePreUploadName === mediaFile.fileNameInfo.fileName;
        const isMatchForEdited = isMatch && mediaFile.isEdited;

        // Match by name: We are guaranteed in this case to not be worrying about ordering,
        // since there should be no truncation of the file name. This means that we can safely
        // handle situations like the ' character being replaced with the _ character.
        if (isMatch && firstMediaFileIndex === -1) {
          firstMediaFileIndex = i;
        } else if (isMatchForEdited && secondMediaFileIndex === -1) {
          secondMediaFileIndex = i;
        }

        if (firstMediaFileIndex >= 0 && secondMediaFileIndex >= 0) {
          break;
        }
      }
    }

    // If we have didn't run the above check OR the above check didn't find anything,
    // we fall back to the by-order matching logic.
    if (firstMediaFileIndex === -1) {
      for (let i = 0; i < mediaFiles.length; i++) {
        const mediaFile = mediaFiles[i];
        invariant(mediaFile);

        const { fileName: mediaFileName, prefix: mediaFilePrefix } =
          mediaFile.fileNameInfo;

        const isMatch =
          mediaFileName === mediaFileProvisionalName ||
          mediaFilePrefix === mediaFilePreUploadTruncatedPrefix;
        const isMatchForEdited = isMatch && mediaFile.isEdited;

        // Match by order: We are not guaranteed to have original file names (i.e., without
        // truncation or character replacement), so we match by the order of the files instead.
        if (isMatch && firstMediaFileIndex === -1) {
          firstMediaFileIndex = i;
          continue;
        }

        // TODO: This does not handle the (yet to repro) case of "an edited file
        // has no corresponding original."
        if (isMatchForEdited && secondMediaFileIndex === -1) {
          secondMediaFileIndex = i;
          continue;
        }

        break;
      }
    }

    // None of the above matching strategies found a match.
    if (firstMediaFileIndex === -1) {
      result.warnings.push(
        `Unable to find media file matching name '${mediaFileProvisionalName}'.`,
      );
      continue;
    }

    const elementsToTake = secondMediaFileIndex === -1 ? 1 : 2;
    const [originalMediaFile, editedMediaFile] = mediaFiles.splice(
      firstMediaFileIndex,
      elementsToTake,
    );

    invariant(originalMediaFile);

    result.fileGroups.push({
      editedMedia: editedMediaFile,
      metadata: metadataFile,
      originalMedia: originalMediaFile,
    });
  }

  if (mediaFiles.length > 0) {
    result.warnings.push(
      `Found ${formatNumber(mediaFiles.length)} media files with no matching metadata in ${folderPath}.`,
    );
  }

  return result;
};

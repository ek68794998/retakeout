import { join as joinPath } from "node:path";
import { log, outro, progress } from "@clack/prompts";
import type { GoogleTakeoutMetadataFile } from "../googlePhotos/models";
import type { OriginalMediaFile } from "../originalPhotos/models";
import { toError } from "../utility/error";
import { copyFileAsync, existsAsync } from "../utility/fs";
import type { AdventurePromise } from "./models";

export const runCopyOriginalsAdventureAsync = async (
  metadataFiles: GoogleTakeoutMetadataFile[],
  originalFileMap: Record<string, OriginalMediaFile[]>,
): AdventurePromise => {
  const copyProgress = progress({ max: metadataFiles.length });
  copyProgress.start("Matching metadata files to media files one by one");

  const errors: string[] = [];

  for (const metadataFile of metadataFiles) {
    try {
      const mediaFileName = metadataFile.data.title;
      const expectedMediaFilePath = joinPath(
        metadataFile.directoryPath,
        mediaFileName,
      );

      if (await existsAsync(expectedMediaFilePath)) {
        continue;
      }

      const [originalFile] = originalFileMap[mediaFileName] ?? [];

      if (!originalFile) {
        errors.push(
          `No original file found for metadata file: ${mediaFileName}`,
        );
        break;
      }

      await copyFileAsync(originalFile.path, expectedMediaFilePath);
    } catch (e) {
      const error = toError(e);
      errors.push(
        `Unexpected error on metadata file ${metadataFile.fileNameInfo.fileName}: ${error}`,
      );
      break;
    } finally {
      copyProgress.advance(1);
    }
  }

  copyProgress.stop("Finished matching metadata and media files.");

  if (errors.length > 0) {
    log.error(
      `The following errors were encountered:\n  - ${errors.join("\n  - ")}`,
    );
    outro(
      "Not proceeding to process media files as there were errors encountered during file matching.",
    );

    return { code: "unexpectedErrors" };
  }

  return { code: "success" };
};

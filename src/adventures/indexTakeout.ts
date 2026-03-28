import { basename, dirname } from "node:path";
import { progress } from "@clack/prompts";
import { AlbumMetadataFileName } from "../googlePhotos/constants";
import {
  getFileNameInfo,
  hasExactFileNameMatchAsync,
} from "../googlePhotos/helpers";
import {
  type GoogleTakeoutMetadataFile,
  googlePhotosTakeoutMetadataSchema,
} from "../googlePhotos/models";
import { readFileAsync, walkDirAsync } from "../utility/fs";
import { formatNumber } from "../utility/number";
import type { AdventurePromise } from "./models";

export const runIndexTakeoutAdventureAsync = async (
  takeoutDirectory: string,
): AdventurePromise<{
  metadataFiles: GoogleTakeoutMetadataFile[];
}> => {
  const indexProgress = progress();
  indexProgress.start("Deleting Google Takeout media files");

  const metadataFiles: GoogleTakeoutMetadataFile[] = [];
  let indexedCount = 0;

  await walkDirAsync(takeoutDirectory, async (filePath) => {
    const fileName = basename(filePath);

    if (!filePath.endsWith(".json") || fileName === AlbumMetadataFileName) {
      // Skip non-JSON files (in Google Takeout, equivalent to media files)
      // and album metadata files.
      return;
    }

    indexProgress.message(`Checking ${fileName}...`);

    const fileDirectory = dirname(filePath);
    const fileContent = await readFileAsync(filePath, "utf8");
    const jsonContent: unknown = JSON.parse(fileContent);
    const metadata = googlePhotosTakeoutMetadataSchema.parse(jsonContent);

    metadataFiles.push({
      data: metadata,
      directoryPath: fileDirectory,
      fileNameInfo: getFileNameInfo(fileName),
      hasExactFileNameMatch: await hasExactFileNameMatchAsync(
        fileDirectory,
        metadata,
      ),
    });

    indexProgress.advance(1);
    indexedCount++;
  });

  indexProgress.stop(
    `Found ${formatNumber(indexedCount)} Google Takeout media files referenced by metadata files in '${takeoutDirectory}'.`,
  );

  return { code: "success", metadataFiles };
};

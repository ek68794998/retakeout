import { join as joinPath } from "node:path";
import { log, progress } from "@clack/prompts";
import { AlbumMetadataFileName } from "../googlePhotos/constants";
import { googlePhotosTakeoutAlbumMetadataSchema } from "../googlePhotos/models";
import { toError } from "../utility/error";
import {
  existsAsync,
  isValidFolderName,
  readDirAsync,
  readFileAsync,
  renameAsync,
} from "../utility/fs";
import type { AdventurePromise } from "./models";

export const runFixAlbumNamesAdventureAsync = async (
  extractToPath: string,
): AdventurePromise => {
  const takeoutDirectory = joinPath(extractToPath, "Takeout", "Google Photos");
  const directories = await readDirAsync(takeoutDirectory);

  const renameProgress = progress({ max: directories.length });
  renameProgress.start("Renaming album folders back to original names");

  const errors: string[] = [];

  for (const directory of directories) {
    try {
      const directoryPath = joinPath(takeoutDirectory, directory);

      const albumMetadataPath = joinPath(directoryPath, AlbumMetadataFileName);

      if (!(await existsAsync(albumMetadataPath))) {
        continue;
      }

      const fileContent = await readFileAsync(albumMetadataPath, "utf8");
      const jsonContent: unknown = JSON.parse(fileContent);
      const albumMetadata =
        googlePhotosTakeoutAlbumMetadataSchema.parse(jsonContent);

      if (!isValidFolderName(albumMetadata.title)) {
        throw new Error(`Invalid folder name: ${albumMetadata.title}`);
      }

      const newDirectoryPath = joinPath(takeoutDirectory, albumMetadata.title);

      await renameAsync(directoryPath, newDirectoryPath);
    } catch (e) {
      const error = toError(e);
      errors.push(`Unexpected error on album ${directory}: ${error.message}`);
    } finally {
      renameProgress.advance(1);
    }
  }

  renameProgress.stop("Finished renaming albums.");

  if (errors.length > 0) {
    log.warning(
      `The following errors were encountered:\n  - ${errors.join("\n  - ")}`,
    );
  }

  return { code: "success" };
};

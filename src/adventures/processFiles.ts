import { spinner } from "@clack/prompts";
import type { FirstMatchLogic } from "../googlePhotos/models";
import { processGooglePhotosTakeoutAsync } from "../googlePhotos/processor";
import { formatNumber } from "../utility/number";
import type { AdventurePromise } from "./models";

export const runProcessFilesAdventureAsync = async (
  sourcePath: string,
  firstMatchLogic: FirstMatchLogic,
  timeZone: string,
): AdventurePromise<{ errors: string[] }> => {
  const walkSpinner = spinner();
  walkSpinner.start("Processing files...");

  const errors: string[] = [];
  let albumCount = 0;
  let fileCount = 0;
  let photoFolderCount = 0;

  await processGooglePhotosTakeoutAsync(
    sourcePath,
    {
      error: ({ error, filePath }) => {
        errors.push(`(ERROR) ${filePath}: ${error.message}`);
      },
      progress: ({ albums, files, photoFolders }) => {
        albumCount += albums ?? 0;
        fileCount += files ?? 0;
        photoFolderCount += photoFolders ?? 0;

        walkSpinner.message(
          `Discovered ${formatNumber(albumCount)} albums and ${formatNumber(photoFolderCount)} photo folders; ${formatNumber(fileCount)} files processed...`,
        );
      },
      warning: ({ message }) => {
        errors.push(`(WARNING) ${message}`);
      },
    },
    {
      firstMatchLogic,
      timeZone,
    },
  );

  walkSpinner.stop(
    `Processed ${formatNumber(fileCount)} files across loose photo folders and ${formatNumber(albumCount)} albums.`,
  );

  return { code: "success", errors };
};

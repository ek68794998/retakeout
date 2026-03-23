import { spinner } from "@clack/prompts";
import { processGooglePhotosTakeoutAsync } from "../googlePhotos/processor";
import { formatNumber } from "../utility/number";
import type { AdventureFn } from "./models";

export const runProcessFilesAdventureAsync: AdventureFn<
  [string, string[]]
> = async (sourcePath, errorsOutput) => {
  const walkSpinner = spinner();
  walkSpinner.start("Processing files...");

  let albumCount = 0;
  let fileCount = 0;
  let photoFolderCount = 0;

  await processGooglePhotosTakeoutAsync(sourcePath, {
    error: ({ error, filePath }) => {
      errorsOutput.push(`(ERROR) ${filePath}: ${error.message}`);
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
      errorsOutput.push(`(WARNING) ${message}`);
    },
  });

  walkSpinner.stop(
    `Processed ${formatNumber(fileCount)} files across loose photo folders and ${formatNumber(albumCount)} albums.`,
  );

  return "success";
};

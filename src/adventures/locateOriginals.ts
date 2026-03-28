import os from "node:os";
import { isCancel, outro, spinner } from "@clack/prompts";
import type { OriginalMediaFile } from "../originalPhotos/models";
import { indexOriginalPhotosAsync } from "../originalPhotos/readers";
import { path } from "../prompts/path";
import { getRootDirectory } from "./helpers";
import { runIndexOriginalsAdventureAsync } from "./indexOriginals";
import type { AdventurePromise } from "./models";

export const runLocateOriginalsAdventureAsync = async (): AdventurePromise<{
  duplicateFileNames: Set<string>;
  originalFileMap: Record<string, OriginalMediaFile>;
}> => {
  const root = getRootDirectory();
  const pathResult = await path({
    directory: true,
    initialValue: os.homedir(),
    message:
      "Directory containing your photo originals (it's okay if they're in subfolders):",
    root,
  });

  if (isCancel(pathResult)) {
    outro("Aborted.");
    return { code: "cancelled" };
  }

  const indexingSpinner = spinner();
  indexingSpinner.start("Checking for ZIP files...");

  const originalFiles = await indexOriginalPhotosAsync(pathResult);
  const originalFileMap: Record<string, OriginalMediaFile> = {};

  const duplicateMediaFiles: [OriginalMediaFile, OriginalMediaFile][] = [];

  for (const file of originalFiles) {
    const firstInstance = originalFileMap[file.name];
    if (firstInstance) {
      duplicateMediaFiles.push([firstInstance, file]);
    }

    originalFileMap[file.name] = file;
  }

  return runIndexOriginalsAdventureAsync(pathResult);
};

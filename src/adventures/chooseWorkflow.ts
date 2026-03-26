import os from "node:os";
import { isCancel, outro, select, spinner } from "@clack/prompts";
import type { OriginalMediaFile } from "../originalPhotos/models";
import { indexOriginalPhotosAsync } from "../originalPhotos/readers";
import { path } from "../prompts/path";
import { getRootDirectory } from "./helpers";
import { runIndexOriginalsAdventureAsync } from "./indexOriginals";
import type { AdventurePromise } from "./models";

export const runChooseWorkflowAdventureAsync = async (): AdventurePromise<{
  duplicateFileNames?: Set<string>;
  originalFileMap?: Record<string, OriginalMediaFile>;
  workflow?: "hasOriginals" | "noOriginals";
}> => {
  const workflow = await select({
    message:
      "Do you have the original, pre-upload files corresponding to your Google Takeout ZIP files download?",
    options: [
      {
        label: "I have only the ZIP files",
        value: "noOriginals",
      },
      {
        label:
          "I have the ZIP files, and a folder containing the original files (uncommon)",
        value: "hasOriginals",
      },
    ],
  });

  if (isCancel(workflow)) {
    outro("Aborted.");
    return { code: "cancelled" };
  }

  if (workflow === "noOriginals") {
    return { code: "success", workflow };
  }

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

  const indexingResult = await runIndexOriginalsAdventureAsync(pathResult);

  return { ...indexingResult, workflow };
};

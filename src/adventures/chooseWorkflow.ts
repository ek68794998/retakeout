import { isCancel, outro, select, spinner } from "@clack/prompts";
import os from "os";
import type { OriginalMediaFile } from "../originalPhotos/models";
import { indexOriginalPhotosAsync } from "../originalPhotos/readers";
import { path } from "../prompts/path";
import { getRootDirectory } from "./helpers";
import type { AdventurePromise } from "./models";

export const runChooseWorkflowAdventureAsync = async (): AdventurePromise<{
  originalFiles?: OriginalMediaFile[];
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

  indexingSpinner.stop(`Found ${originalFiles.length} media files.`);

  return { code: "success", originalFiles, workflow };
};

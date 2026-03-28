import { isCancel, outro, select } from "@clack/prompts";
import type { OriginalMediaFile } from "../originalPhotos/models";
import type { AdventurePromise } from "./models";

export const runChooseWorkflowAdventureAsync = async (): AdventurePromise<{
  duplicateFileNames?: Set<string>;
  originalFileMap?: Record<string, OriginalMediaFile>;
  workflow: "hasOriginals" | "noOriginals";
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

  return { code: "success", workflow };
};

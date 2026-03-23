import { confirm, isCancel, outro } from "@clack/prompts";
import type { AdventurePromise } from "./models";

export const runConfirmFolderAdventureAsync = async (
  zipFiles: string[],
): AdventurePromise => {
  const shouldContinue = await confirm({
    message: `The selected directory contains ${zipFiles.length} Google Takeout ZIP files. Proceed?`,
  });

  if (!shouldContinue || isCancel(shouldContinue)) {
    outro("Aborted.");
    return { code: "cancelled" };
  }

  return { code: "success" };
};

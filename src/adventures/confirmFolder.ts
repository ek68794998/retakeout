import { confirm, outro } from "@clack/prompts";
import type { AdventureFn } from "./models";

export const runConfirmFolderAdventureAsync: AdventureFn<[string[]]> = async (
  zipFiles,
) => {
  const shouldContinue = await confirm({
    message: `The selected directory contains ${zipFiles.length} Google Takeout ZIP files. Proceed?`,
  });

  if (!shouldContinue) {
    outro("Aborted.");
    return "cancelled";
  }

  return "success";
};

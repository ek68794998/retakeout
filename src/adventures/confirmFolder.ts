import { confirm, isCancel, outro, select } from "@clack/prompts";
import { existsAsync, readDirAsync } from "../utility/fs";
import { formatNumber } from "../utility/number";
import type { AdventurePromise } from "./models";

export const runConfirmFolderAdventureAsync = async (
  extractToPath: string,
  zipFiles: string[],
): AdventurePromise<{ doExtraction: boolean }> => {
  const hasTakeoutDirectory =
    (await existsAsync(extractToPath)) &&
    (await readDirAsync(extractToPath)).length > 0;

  if (hasTakeoutDirectory) {
    const skipOrExtract = await select({
      message: `There is already an existing Google Takeout directory at ${extractToPath}. Proceed?`,
      options: [
        {
          label:
            "Yes, skip extracting the ZIP files and use the existing directory",
          value: "skip",
        },
        {
          label: `No, extract the ${formatNumber(zipFiles.length)} ZIP files into the existing directory`,
          value: "extract",
        },
      ],
    });

    if (isCancel(skipOrExtract)) {
      outro("Aborted.");
      return { code: "cancelled" };
    }

    return { code: "success", doExtraction: skipOrExtract === "extract" };
  }

  const shouldExtract = await confirm({
    message: `The selected directory contains ${formatNumber(zipFiles.length)} Google Takeout ZIP files. Proceed to extract?`,
  });

  if (!shouldExtract || isCancel(shouldExtract)) {
    outro("Aborted.");
    return { code: "cancelled" };
  }

  return { code: "success", doExtraction: true };
};

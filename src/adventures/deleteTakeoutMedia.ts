import { basename } from "node:path";
import { spinner } from "@clack/prompts";
import { rmAsync, walkDirAsync } from "../utility/fs";
import { formatNumber } from "../utility/number";
import type { AdventurePromise } from "./models";

export const runDeleteTakeoutMediaAdventureAsync = async (
  containingDirectory: string,
  doNotDeleteList: string[],
): AdventurePromise => {
  const doNotDelete = new Set(doNotDeleteList);

  const deleteProgress = spinner();
  deleteProgress.start("Deleting Google Takeout media files...");

  let deletedCount = 0;

  await walkDirAsync(containingDirectory, async (filePath) => {
    if (filePath.endsWith(".json")) {
      // In Google Takeout, media files are all the non-JSON files.
      return;
    }

    const fileName = basename(filePath);

    if (doNotDelete.has(fileName)) {
      return;
    }

    deleteProgress.message(`Deleting ${fileName}...`);

    await rmAsync(filePath);

    deletedCount++;
  });

  deleteProgress.stop(
    `Deleted ${formatNumber(deletedCount)} Google Takeout media files from '${containingDirectory}'. These will be replaced with copies of the originals.`,
  );

  return { code: "success" };
};

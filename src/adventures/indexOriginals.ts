import { confirm, isCancel, spinner } from "@clack/prompts";
import type { OriginalMediaFile } from "../originalPhotos/models";
import { indexOriginalPhotosAsync } from "../originalPhotos/readers";
import { fslog } from "../utility/fslog";
import { formatNumber } from "../utility/number";
import { entriesOf } from "../utility/object";
import type { AdventurePromise } from "./models";

export const runIndexOriginalsAdventureAsync = async (
  originalsDirectory: string,
): AdventurePromise<{
  originalFileMap: Record<string, OriginalMediaFile[]>;
}> => {
  const indexingSpinner = spinner();
  indexingSpinner.start("Scanning for original media files");

  const originalFiles = await indexOriginalPhotosAsync(originalsDirectory);
  const originalFileMap: Record<string, OriginalMediaFile[]> = {};

  let duplicateCount = 0;

  for (const file of originalFiles) {
    if (file.name in originalFileMap) {
      duplicateCount++;
    }

    const fileMapEntry = originalFileMap[file.name] ?? [];
    fileMapEntry.push(file);

    originalFileMap[file.name] = fileMapEntry;
  }

  if (duplicateCount) {
    indexingSpinner.message(
      `Found ${formatNumber(originalFiles.length)} media files, of which ${formatNumber(duplicateCount)} are duplicates; writing to log file`,
    );

    fslog.startBuffering();

    for (const [fileName, files] of entriesOf(originalFileMap)) {
      if (files.length <= 1) {
        continue;
      }

      const logLines = [
        `Name: ${fileName}`,
        ...files.map((file) => `  - ${file.path}`),
      ];

      fslog.warning(logLines.join("\n"));
    }

    fslog.stopBuffering();
    indexingSpinner.stop(
      `Scanned ${formatNumber(originalFiles.length)} media files and found ${formatNumber(duplicateCount)} duplicates.`,
    );

    const shouldContinue = await confirm({
      message: `You can continue, but any Google Takeout metadata files that reference these duplicates will cause the process to be halted. Proceed?`,
    });

    return {
      code:
        isCancel(shouldContinue) || !shouldContinue ? "cancelled" : "success",
      originalFileMap,
    };
  }

  indexingSpinner.stop(
    `Scanned ${formatNumber(originalFiles.length)} media files and found no duplicates.`,
  );

  return { code: "success", originalFileMap };
};

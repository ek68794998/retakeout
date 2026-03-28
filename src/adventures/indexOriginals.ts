import { confirm, isCancel, log, spinner } from "@clack/prompts";
import type { OriginalMediaFile } from "../originalPhotos/models";
import { indexOriginalPhotosAsync } from "../originalPhotos/readers";
import { getCrcHash } from "../utility/file";
import { readFileAsync } from "../utility/fs";
import type { AdventurePromise } from "./models";

export const runIndexOriginalsAdventureAsync = async (
  containingDirectory: string,
): AdventurePromise<{
  duplicateFileNames: Set<string>;
  originalFileMap: Record<string, OriginalMediaFile>;
}> => {
  const indexingSpinner = spinner();
  indexingSpinner.start("Checking for ZIP files...");

  const originalFiles = await indexOriginalPhotosAsync(containingDirectory);
  const originalFileMap: Record<string, OriginalMediaFile> = {};

  const duplicateMediaFiles: [OriginalMediaFile, OriginalMediaFile][] = [];

  for (const file of originalFiles) {
    const firstInstance = originalFileMap[file.name];
    if (firstInstance) {
      duplicateMediaFiles.push([firstInstance, file]);
    }

    originalFileMap[file.name] = file;
  }

  indexingSpinner.stop(`Found ${originalFiles.length} media files.`);

  if (duplicateMediaFiles.length) {
    log.warning(`Duplicate file names found: ${duplicateMediaFiles.length}`);

    for (const [first, second] of duplicateMediaFiles) {
      const firstContent = await readFileAsync(first.path);
      const firstCrc = getCrcHash(firstContent);

      const secondContent = await readFileAsync(second.path);
      const secondCrc = getCrcHash(secondContent);

      log.warning(
        `Name: ${first.name}\nCRCs ${firstCrc === secondCrc ? "match" : "do not match"}\n${first.path} (${firstCrc})\nAlso at: ${second.path} (${secondCrc})`,
      );
    }

    const shouldContinue = await confirm({
      message: `If you continue, any Google Takeout metadata files referencing these duplicates will not be able to be resolved to the correct original. Proceed?`,
    });

    return {
      code:
        isCancel(shouldContinue) || !shouldContinue ? "cancelled" : "success",
      duplicateFileNames: new Set(
        duplicateMediaFiles.map(([first]) => first.name),
      ),
      originalFileMap,
    };
  }

  return { code: "success", duplicateFileNames: new Set(), originalFileMap };
};

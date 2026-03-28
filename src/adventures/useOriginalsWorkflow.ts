import { join as joinPath } from "node:path";
import { log, outro, progress } from "@clack/prompts";
import { getCrcHash } from "../utility/file";
import { copyFileAsync, existsAsync, readFileAsync } from "../utility/fs";
import { formatNumber } from "../utility/number";
import { runDeleteTakeoutMediaAdventureAsync } from "./deleteTakeoutMedia";
import { runIndexOriginalsAdventureAsync } from "./indexOriginals";
import { runIndexTakeoutAdventureAsync } from "./indexTakeout";
import type { AdventurePromise } from "./models";

export const runUseOriginalsWorkflowAdventureAsync = async (
  originalsFolder: string,
  takeoutFolder: string,
): AdventurePromise => {
  const { code: indexTakeoutResultCode, metadataFiles } =
    await runIndexTakeoutAdventureAsync(takeoutFolder);

  if (indexTakeoutResultCode !== "success") {
    return { code: indexTakeoutResultCode };
  }

  const { code: indexOriginalsResultCode, originalFileMap } =
    await runIndexOriginalsAdventureAsync(originalsFolder);

  if (indexOriginalsResultCode !== "success") {
    return { code: indexOriginalsResultCode };
  }

  const takeoutMediaFilesMappedToOriginal: string[] = [];
  const takeoutMediaFilesMappedToOriginalWithDuplicate: string[] = [];
  const takeoutMediaFilesWithExactMatch: string[] = [];
  const takeoutMediaFilesWithNoOriginalOrExactMatch: string[] = [];

  for (const metadataFile of metadataFiles) {
    const fileName = metadataFile.data.title;
    const originalFiles = originalFileMap[fileName];

    if (metadataFile.hasExactFileNameMatch) {
      takeoutMediaFilesWithExactMatch.push(fileName);
      continue;
    }

    if (originalFiles) {
      if (originalFiles.length > 1) {
        const crcs = new Set<string>();

        for (const originalFile of originalFiles) {
          const content = await readFileAsync(originalFile.path);
          const crc = getCrcHash(content);
          crcs.add(crc);
        }

        if (crcs.size > 1) {
          takeoutMediaFilesMappedToOriginalWithDuplicate.push(fileName);
          continue;
        }
      }

      takeoutMediaFilesMappedToOriginal.push(fileName);
      continue;
    }

    takeoutMediaFilesWithNoOriginalOrExactMatch.push(fileName);
  }

  let isHalted = false;

  const logMessages = [
    "Metadata files in the Google Takeout directory were able to be linked to media as follows:",
    takeoutMediaFilesWithExactMatch.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesWithExactMatch.length)} cleanly match a Takeout file name in the same folder.`,
    takeoutMediaFilesMappedToOriginal.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesMappedToOriginal.length)} cleanly match an original file name.`,
    takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0 &&
      `  ✗ ${formatNumber(takeoutMediaFilesWithNoOriginalOrExactMatch.length)} match neither an original nor a Takeout file name cleanly.`,
    takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0 &&
      `  ✗ ${formatNumber(takeoutMediaFilesMappedToOriginalWithDuplicate.length)} match an original file name, but which has multiple copies with different checksums.`,
  ];

  log.info(logMessages.filter(Boolean).join("\n"));

  if (takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0) {
    let warning = `The following media files are referenced but no corresponding original was found:`;

    for (const mediaFileName of takeoutMediaFilesWithNoOriginalOrExactMatch) {
      warning += `\n  - ${mediaFileName}`;
    }

    log.error(warning);
    isHalted = true;
  }

  if (takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0) {
    let warning = `There are multiple copies of the following referenced media files, each with a different checksum:`;

    for (const mediaFileName of takeoutMediaFilesMappedToOriginalWithDuplicate) {
      warning += `\n  - ${mediaFileName}`;
    }

    log.error(warning);
    isHalted = true;
  }

  if (isHalted) {
    outro(
      "Linking of metadata files to originals cannot proceed, as it would lead to data loss.",
    );
    return { code: "unexpectedErrors" };
  }

  const { code: deleteTakeoutMediaResultCode } =
    await runDeleteTakeoutMediaAdventureAsync(
      takeoutFolder,
      takeoutMediaFilesWithExactMatch,
    );

  if (deleteTakeoutMediaResultCode !== "success") {
    return { code: deleteTakeoutMediaResultCode };
  }

  const copyProgress = progress({ max: metadataFiles.length });
  copyProgress.start("Matching metadata files to media files one by one");

  const errors: string[] = [];

  for (const metadataFile of metadataFiles) {
    try {
      const mediaFileName = metadataFile.data.title;
      const expectedMediaFilePath = joinPath(
        metadataFile.directoryPath,
        mediaFileName,
      );

      if (await existsAsync(expectedMediaFilePath)) {
        continue;
      }

      const [originalFile] = originalFileMap[mediaFileName] ?? [];

      if (!originalFile) {
        errors.push(
          `No original file found for metadata file: ${mediaFileName}`,
        );
        break;
      }

      await copyFileAsync(originalFile.path, expectedMediaFilePath);
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      errors.push(`Unexpected error: ${error}`);
      break;
    } finally {
      copyProgress.advance(1);
    }
  }

  copyProgress.stop("Finished matching metadata and media files.");

  if (errors.length > 0) {
    log.error(
      `The following errors were encountered:\n  - ${errors.join("\n  - ")}`,
    );
    outro(
      "Not proceeding to process media files as there were errors encountered during file matching.",
    );

    return { code: "unexpectedErrors" };
  }

  // TODO: Break down the above code into smaller adventures.

  return { code: "success" };
};

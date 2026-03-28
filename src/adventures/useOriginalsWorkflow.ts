import { log, outro } from "@clack/prompts";
import { getCrcHash } from "../utility/file";
import { readFileAsync } from "../utility/fs";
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
  const takeoutMediaFilesWithNoOriginalButExactMatch: string[] = [];
  const takeoutMediaFilesWithNoOriginalOrExactMatch: string[] = [];

  for (const metadataFile of metadataFiles) {
    const fileName = metadataFile.data.title;
    const originalFiles = originalFileMap[fileName];

    if (metadataFile.hasExactFileNameMatch) {
      takeoutMediaFilesWithNoOriginalButExactMatch.push(fileName);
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
    "Metadata files in the Google Takeout directory were able to be linked as follows:",
    takeoutMediaFilesMappedToOriginal.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesMappedToOriginal.length)} cleanly match an original file.`,
    takeoutMediaFilesWithNoOriginalButExactMatch.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesWithNoOriginalButExactMatch.length)} have no original, but cleanly match a Takeout file name.`,
    takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0 &&
      `  ✗ ${formatNumber(takeoutMediaFilesWithNoOriginalOrExactMatch.length)} have neither an original nor a clean file name match.`,
    takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0 &&
      `  ✗ ${formatNumber(takeoutMediaFilesMappedToOriginalWithDuplicate.length)} match an original file with a duplicate name and non-matching CRC.`,
  ];

  log.info(logMessages.filter(Boolean).join("\n"));

  if (takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0) {
    let warning = `The following metadata files point to media files that do not have a corresponding original:`;

    for (const mediaFileName of takeoutMediaFilesWithNoOriginalOrExactMatch) {
      warning += `\n  - ${mediaFileName}`;
    }

    log.error(warning);
    isHalted = true;
  }

  if (takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0) {
    let warning = `The following metadata files point to pre-upload media files which share names but have different checksums:`;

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
      takeoutMediaFilesWithNoOriginalButExactMatch,
    );

  if (deleteTakeoutMediaResultCode !== "success") {
    return { code: deleteTakeoutMediaResultCode };
  }

  // TODO: Break down the above code into smaller adventures.
  // TODO: Copy the original files from the originals directory to be next to their correspoinding metadata.
  // TODO: Fix the return status code below.

  return { code: "unexpectedErrors" };
};

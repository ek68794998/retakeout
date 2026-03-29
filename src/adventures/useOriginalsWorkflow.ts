import { join as joinPath } from "node:path";
import { isCancel, log, outro, progress, select } from "@clack/prompts";
import { toError } from "../utility/error";
import { copyFileAsync, existsAsync } from "../utility/fs";
import { getImagePerceptualHashAsync } from "../utility/image";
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

  const matchingSpinner = progress({
    max: metadataFiles.length,
  });
  matchingSpinner.start(
    "Finding best media matches for Takeout metadata files",
  );

  for (const metadataFile of metadataFiles) {
    matchingSpinner.advance(1);

    const fileName = metadataFile.data.title;
    const originalFiles = originalFileMap[fileName];

    if (metadataFile.hasExactFileNameMatch) {
      matchingSpinner.message(
        `Found exact file match in Takeout for ${fileName}`,
      );
      takeoutMediaFilesWithExactMatch.push(fileName);
      continue;
    }

    if (originalFiles) {
      if (originalFiles.length > 1) {
        matchingSpinner.message(
          `Found multiple matches for ${fileName}; checking image contents`,
        );

        const crcs = new Set<string>();

        for (const originalFile of originalFiles) {
          const crc = await getImagePerceptualHashAsync(originalFile.path, {
            threshold: 2,
          });
          crcs.add(crc);
        }

        if (crcs.size > 1) {
          matchingSpinner.message(
            `Found ${formatNumber(crcs.size)} file matches for ${fileName}`,
          );
          takeoutMediaFilesMappedToOriginalWithDuplicate.push(fileName);
          continue;
        }
      }

      matchingSpinner.message(
        `Found single original file match for ${fileName}`,
      );
      takeoutMediaFilesMappedToOriginal.push(fileName);
      continue;
    }

    matchingSpinner.message(`Unable to find any match for ${fileName}`);
    takeoutMediaFilesWithNoOriginalOrExactMatch.push(fileName);
  }

  matchingSpinner.stop("Finished matching metadata files to media");

  const logMessages = [
    "Metadata files in the Google Takeout directory were able to be linked to media as follows:",
    takeoutMediaFilesWithExactMatch.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesWithExactMatch.length)} cleanly match a Takeout file name in the same folder.`,
    takeoutMediaFilesMappedToOriginal.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesMappedToOriginal.length)} cleanly match an original file name.`,
    takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0 &&
      `  ⚠ ${formatNumber(takeoutMediaFilesMappedToOriginalWithDuplicate.length)} match an original file name, but which has multiple copies with different checksums.`,
    takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0 &&
      `  ✗ ${formatNumber(takeoutMediaFilesWithNoOriginalOrExactMatch.length)} match neither an original nor a Takeout file name cleanly.`,
  ];

  log.info(logMessages.filter(Boolean).join("\n"));

  if (takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0) {
    let message = `The following media files are referenced but no matching file was found:`;

    takeoutMediaFilesWithNoOriginalOrExactMatch.sort();
    for (const mediaFileName of takeoutMediaFilesWithNoOriginalOrExactMatch) {
      message += `\n  - ${mediaFileName}`;
    }

    log.error(message);

    outro(
      "Linking of metadata files to originals cannot proceed, as it would lead to data loss.",
    );
    return { code: "unexpectedErrors" };
  }

  if (takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0) {
    let message = `There are multiple copies of the following referenced media files, each with a different checksum:`;

    takeoutMediaFilesMappedToOriginalWithDuplicate.sort();
    for (const mediaFileName of takeoutMediaFilesMappedToOriginalWithDuplicate) {
      message += `\n  - ${mediaFileName}`;
    }

    log.warning(message);

    const howToResolveDuplicates = await select({
      message: "How would you like to handle these duplicates?",
      options: [
        {
          label:
            "Use the first duplicate found (best if the originals contain copies)",
          value: "useFirst",
        },
        {
          label: "Cancel the operation (avoids any data loss)",
          value: "abort",
        },
      ],
    });

    if (
      isCancel(howToResolveDuplicates) ||
      howToResolveDuplicates === "abort"
    ) {
      outro("Aborting.");
      return { code: "cancelled" };
    }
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
      const error = toError(e);
      errors.push(
        `Unexpected error on metadata file ${metadataFile.fileNameInfo.fileName}: ${error}`,
      );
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

import { intro, log, note, outro } from "@clack/prompts";
import { getCrcHash } from "../utility/file";
import { readFileAsync } from "../utility/fs";
import { formatNumber } from "../utility/number";
import { runCheckExifToolAdventureAsync } from "./checkExifTool";
import { runChooseWorkflowAdventureAsync } from "./chooseWorkflow";
import { runChooseZipDirectoryAdventureAsync } from "./chooseZipDirectory";
import { runConfirmFolderAdventureAsync } from "./confirmFolder";
import { runDeleteTakeoutMediaAdventureAsync } from "./deleteTakeoutMedia";
import { runExtractZipFilesAdventureAsync } from "./extractZipFiles";
import { runIndexOriginalsAdventureAsync } from "./indexOriginals";
import { runIndexTakeoutAdventureAsync } from "./indexTakeout";
import { runLocateOriginalsAdventureAsync } from "./locateOriginals";
import type { AdventurePromise } from "./models";
import { runProcessFilesAdventureAsync } from "./processFiles";

export const runMainAdventureAsync = async (): AdventurePromise => {
  intro("Retakeout");

  const exifToolResult = await runCheckExifToolAdventureAsync();

  if (exifToolResult.code !== "success") {
    return { code: exifToolResult.code };
  }

  const { code: chooseWorkflowResultCode, workflow } =
    await runChooseWorkflowAdventureAsync();

  if (chooseWorkflowResultCode !== "success") {
    return { code: chooseWorkflowResultCode };
  }

  let folderContainingOriginals: string | undefined;

  if (workflow === "hasOriginals") {
    const { code: locateOriginalsResultCode, originalsFolderPath } =
      await runLocateOriginalsAdventureAsync();

    if (locateOriginalsResultCode !== "success") {
      return { code: locateOriginalsResultCode };
    }

    folderContainingOriginals = originalsFolderPath;
  }

  const {
    code: chooseZipResultCode,
    selectedPath,
    zipFiles,
  } = await runChooseZipDirectoryAdventureAsync();

  if (chooseZipResultCode !== "success") {
    return { code: chooseZipResultCode };
  }

  const confirmResult = await runConfirmFolderAdventureAsync(zipFiles);

  if (confirmResult.code !== "success") {
    return { code: confirmResult.code };
  }

  const extractToPath = `${selectedPath}/retakeout`;
  const extractResult = await runExtractZipFilesAdventureAsync(
    selectedPath,
    extractToPath,
    zipFiles,
  );

  if (extractResult.code !== "success") {
    return { code: extractResult.code };
  }

  if (folderContainingOriginals) {
    const { code: indexTakeoutResultCode, metadataFiles } =
      await runIndexTakeoutAdventureAsync(extractToPath);

    if (indexTakeoutResultCode !== "success") {
      return { code: indexTakeoutResultCode };
    }

    const { code: indexOriginalsResultCode, originalFileMap } =
      await runIndexOriginalsAdventureAsync(folderContainingOriginals);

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
        extractToPath,
        takeoutMediaFilesWithNoOriginalButExactMatch,
      );

    if (deleteTakeoutMediaResultCode !== "success") {
      return { code: deleteTakeoutMediaResultCode };
    }

    // TODO: Break down the above code into smaller adventures.
    // TODO: Copy the original files from the originals directory to be next to their correspoinding metadata.
    // TODO: Fix the return status code below.

    return { code: "unexpectedErrors" };
  }

  const { code: processResultCode, errors } =
    await runProcessFilesAdventureAsync(extractToPath);

  if (processResultCode !== "success") {
    return { code: processResultCode };
  }

  if (errors.length > 0) {
    note(errors.join("\n"), "Please review the following issues");
  }

  outro(
    `Completed ${errors.length > 0 ? `with ${errors.length} errors` : "successfully"}.`,
  );

  return { code: errors.length > 0 ? "unexpectedErrors" : "success" };
};

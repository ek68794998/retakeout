import { intro, note, outro } from "@clack/prompts";
import { runCheckExifToolAdventureAsync } from "./checkExifTool";
import { runChooseTimeZoneAdventureAsync } from "./chooseTimeZone";
import { runChooseWorkflowAdventureAsync } from "./chooseWorkflow";
import { runChooseZipDirectoryAdventureAsync } from "./chooseZipDirectory";
import { runConfirmFolderAdventureAsync } from "./confirmFolder";
import { runExtractZipFilesAdventureAsync } from "./extractZipFiles";
import { runFixAlbumNamesAdventureAsync } from "./fixAlbumNames";
import { getExtractTakeoutToPath } from "./helpers";
import { runLocateOriginalsAdventureAsync } from "./locateOriginals";
import type { AdventurePromise } from "./models";
import { runProcessFilesAdventureAsync } from "./processFiles";
import { runUseOriginalsWorkflowAdventureAsync } from "./useOriginalsWorkflow";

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

  const { code: chooseTimeZoneResultCode, timeZone } =
    await runChooseTimeZoneAdventureAsync();

  if (chooseTimeZoneResultCode !== "success") {
    return { code: chooseTimeZoneResultCode };
  }

  const {
    code: chooseZipResultCode,
    selectedPath,
    zipFiles,
  } = await runChooseZipDirectoryAdventureAsync();

  if (chooseZipResultCode !== "success") {
    return { code: chooseZipResultCode };
  }

  const extractToPath = getExtractTakeoutToPath(selectedPath);
  const { code: confirmFolderResultCode, doExtraction } =
    await runConfirmFolderAdventureAsync(extractToPath, zipFiles);

  if (confirmFolderResultCode !== "success") {
    return { code: confirmFolderResultCode };
  }

  if (doExtraction) {
    const extractResult = await runExtractZipFilesAdventureAsync(
      selectedPath,
      extractToPath,
      zipFiles,
    );

    if (extractResult.code !== "success") {
      return { code: extractResult.code };
    }
  }

  if (folderContainingOriginals) {
    const { code: useOriginalsResultCode } =
      await runUseOriginalsWorkflowAdventureAsync(
        folderContainingOriginals,
        extractToPath,
      );

    if (useOriginalsResultCode !== "success") {
      return { code: useOriginalsResultCode };
    }
  }

  const { code: processResultCode, errors } =
    await runProcessFilesAdventureAsync(
      extractToPath,
      folderContainingOriginals ? "byName" : "byOrder",
      timeZone,
    );

  if (processResultCode !== "success") {
    return { code: processResultCode };
  }

  const { code: renameResultCode } =
    await runFixAlbumNamesAdventureAsync(extractToPath);

  if (renameResultCode !== "success") {
    return { code: renameResultCode };
  }

  if (errors.length > 0) {
    note(errors.join("\n"), "Please review the following issues");
  }

  outro(
    `Completed ${errors.length > 0 ? `with ${errors.length} errors` : "successfully"}.`,
  );

  return { code: errors.length > 0 ? "unexpectedErrors" : "success" };
};

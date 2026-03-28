import { intro, note, outro } from "@clack/prompts";
import { runCheckExifToolAdventureAsync } from "./checkExifTool";
import { runChooseWorkflowAdventureAsync } from "./chooseWorkflow";
import { runChooseZipDirectoryAdventureAsync } from "./chooseZipDirectory";
import { runConfirmFolderAdventureAsync } from "./confirmFolder";
import { runExtractZipFilesAdventureAsync } from "./extractZipFiles";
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

  if (workflow === "hasOriginals") {
    const {
      code: locateOriginalsResultCode,
      duplicateFileNames,
      originalFileMap,
    } = await runLocateOriginalsAdventureAsync();

    // TODO
    return { code: "unexpectedErrors" };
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

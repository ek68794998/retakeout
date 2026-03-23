import { intro, note, outro } from "@clack/prompts";
import { runCheckExifToolAdventureAsync } from "./checkExifTool";
import { runChooseZipDirectoryAdventureAsync } from "./chooseZipDirectory";
import { runConfirmFolderAdventureAsync } from "./confirmFolder";
import { runExtractZipFilesAdventureAsync } from "./extractZipFiles";
import type { AdventureFn } from "./models";
import { runProcessFilesAdventureAsync } from "./processFiles";

export const runMainAdventureAsync: AdventureFn<[]> = async () => {
  intro("Retakeout");

  const exifToolExitCode = await runCheckExifToolAdventureAsync();

  if (exifToolExitCode !== "success") {
    return exifToolExitCode;
  }

  let selectedPath: string | undefined;
  let zipFiles: string[] | undefined;

  const chooseZipExitCode = await runChooseZipDirectoryAdventureAsync(
    (p, z) => {
      selectedPath = p;
      zipFiles = z;
    },
  );

  if (chooseZipExitCode !== "success") {
    return chooseZipExitCode;
  }

  if (!selectedPath || !zipFiles) {
    return "unexpectedErrors";
  }

  const confirmExitCode = await runConfirmFolderAdventureAsync(zipFiles);

  if (confirmExitCode !== "success") {
    return confirmExitCode;
  }

  const extractToPath = `${selectedPath}/retakeout`;
  const extractExitCode = await runExtractZipFilesAdventureAsync(
    selectedPath,
    extractToPath,
    zipFiles,
  );

  if (extractExitCode !== "success") {
    return extractExitCode;
  }

  const errors: string[] = [];
  const processExitCode = await runProcessFilesAdventureAsync(
    extractToPath,
    errors,
  );

  if (processExitCode !== "success") {
    return processExitCode;
  }

  if (errors.length > 0) {
    note(errors.join("\n"), "Please review the following issues");
  }

  outro(
    `Completed ${errors.length > 0 ? `with ${errors.length} errors` : "successfully"}.`,
  );

  return errors.length > 0 ? "unexpectedErrors" : "success";
};

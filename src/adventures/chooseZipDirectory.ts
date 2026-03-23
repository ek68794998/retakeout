import os from "node:os";
import { isCancel, note, outro, spinner } from "@clack/prompts";
import { ZipFileRegex } from "../googlePhotos/constants";
import { path } from "../prompts/path";
import { readDirAsync } from "../utility/fs";
import { getOs } from "../utility/os";
import type { AdventurePromise } from "./models";

export const runChooseZipDirectoryAdventureAsync = async (): AdventurePromise<{
  selectedPath: string;
  zipFiles: string[];
}> => {
  const currentOs = getOs();
  const root = currentOs === "windows" ? "C:\\" : "~/";

  let selectedPath: string;
  let zipFiles: string[];

  while (true) {
    const action = await path({
      directory: true,
      initialValue: os.homedir(),
      message: "Directory containing your Google Takeout ZIP files:",
      root,
    });

    if (isCancel(action)) {
      outro("Cancelled.");
      return { code: "cancelled", selectedPath: "", zipFiles: [] };
    }

    selectedPath = String(action);

    const readDirSpinner = spinner();
    readDirSpinner.start("Checking for ZIP files...");

    const allFiles = await readDirAsync(selectedPath);
    zipFiles = allFiles.filter((file) => ZipFileRegex.test(file));

    const zipFilesFound = zipFiles.length;

    readDirSpinner.stop(`Found ${zipFilesFound} Google Takeout ZIP files.`);

    if (zipFilesFound > 0) {
      break;
    }

    note(
      `There are no ZIP files matching the Google Takeout format in '${selectedPath}'. Please select a different directory.`,
      "No valid ZIP files found",
    );
  }

  return { code: "success", selectedPath, zipFiles };
};

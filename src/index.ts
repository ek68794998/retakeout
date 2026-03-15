import os from "node:os";
import {
  confirm,
  intro,
  isCancel,
  note,
  outro,
  progress,
  spinner,
} from "@clack/prompts";
import { GoogleTakeoutZipRegex } from "./googlePhotos/constants";
import { path } from "./prompts/path";
import { readDirAsync } from "./utility/fs";
import { getOs } from "./utility/os";
import { commandExistsAsync } from "./utility/shell";
import { extractAllFromArchiveAsync } from "./utility/zip";

const main = async () => {
  intro("Retakeout");

  const exiftoolInstalled = await commandExistsAsync("exiftool");

  if (!exiftoolInstalled) {
    note(
      "Please install it from the following link, and ensure it is added to your PATH.\nhttps://exiftool.org/install.html",
      "Exiftool is not installed",
    );
    outro("Unable to continue.");
    return;
  }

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
      return;
    }

    selectedPath = String(action);

    const readDirSpinner = spinner();
    readDirSpinner.start("Checking for ZIP files...");

    const allFiles = await readDirAsync(selectedPath);
    zipFiles = allFiles.filter((file) => GoogleTakeoutZipRegex.test(file));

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

  const shouldContinue = await confirm({
    message: `The selected directory contains ${zipFiles.length} Google Takeout ZIP files. Proceed?`,
  });

  if (!shouldContinue) {
    outro("Aborted.");
    return;
  }

  const extractToPath = `${selectedPath}/retakeout`;
  const extractProgress = progress({ max: zipFiles.length });
  extractProgress.start("Extracting ZIP files...");

  for (const zipFile of zipFiles) {
    extractProgress.message(`Extracting ${zipFile}...`);
    await extractAllFromArchiveAsync(
      `${selectedPath}/${zipFile}`,
      extractToPath,
    );
    extractProgress.advance(1);
  }

  extractProgress.stop(
    `Extracted ${zipFiles.length} Google Takeout ZIP files to '${extractToPath}'.`,
  );

  outro("Done!");
};

main();

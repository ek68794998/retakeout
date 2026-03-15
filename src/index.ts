import os from "node:os";
import { exit } from "node:process";
import {
  confirm,
  intro,
  isCancel,
  note,
  outro,
  progress,
  spinner,
} from "@clack/prompts";
import { ZipFileRegex } from "./googlePhotos/constants";
import { processGooglePhotosTakeoutAsync } from "./googlePhotos/processor";
import { path } from "./prompts/path";
import { readDirAsync } from "./utility/fs";
import { formatNumber } from "./utility/number";
import { getOs } from "./utility/os";
import { commandExistsAsync } from "./utility/shell";
import { extractAllFromArchiveAsync } from "./utility/zip";

const mainAsync = async () => {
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

  const walkSpinner = spinner();
  walkSpinner.start("Processing files...");

  const errors: string[] = [];
  let albumCount = 0;
  let fileCount = 0;
  let photoFolderCount = 0;

  await processGooglePhotosTakeoutAsync(extractToPath, {
    error: ({ error, filePath }) => {
      errors.push(`(ERROR) ${filePath}: ${error.message}`);
    },
    progress: ({ albums, files, photoFolders }) => {
      albumCount += albums ?? 0;
      fileCount += files ?? 0;
      photoFolderCount += photoFolders ?? 0;

      walkSpinner.message(
        `Discovered ${formatNumber(albumCount)} albums and ${formatNumber(photoFolderCount)} photo folders; ${formatNumber(fileCount)} files processed...`,
      );
    },
    warning: ({ message }) => {
      errors.push(`(WARNING) ${message}`);
    },
  });

  walkSpinner.stop(
    `Processed ${formatNumber(fileCount)} files across loose photo folders and ${formatNumber(albumCount)} albums.`,
  );

  if (errors.length > 0) {
    note(errors.join("\n"), "Please review the following issues");
  }

  outro(
    `Completed ${errors.length > 0 ? `with ${errors.length} errors` : "successfully"}.`,
  );

  exit(errors.length > 0 ? 1 : 0);
};

void mainAsync();

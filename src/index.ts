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
import AdmZip from "adm-zip";
import { GoogleTakeoutZipRegex } from "./googlePhotos/constants";
import { path } from "./prompts/path";
import { extractAllFromArchiveAsync } from "./utility/admZip";
import fs from "./utility/fs";
import { getOs } from "./utility/os";

const main = async () => {
  intro("Retakeout");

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

    const allFiles = await fs.readdir(selectedPath);
    zipFiles = allFiles.filter((file) => GoogleTakeoutZipRegex.test(file));

    const zipFilesFound = zipFiles.length;

    readDirSpinner.stop(`Found ${zipFilesFound} Google Takeout ZIP files.`);

    if (zipFilesFound > 0) {
      break;
    }

    note(`No Google Takeout ZIP files found in '${selectedPath}'. Try again.`);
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
    const admZip = new AdmZip(`${selectedPath}/${zipFile}`);
    await extractAllFromArchiveAsync(admZip, extractToPath, true);
    extractProgress.advance(1);
  }

  extractProgress.stop(
    `Extracted ${zipFiles.length} Google Takeout ZIP files to '${extractToPath}'.`,
  );

  outro("Done!");
};

main();

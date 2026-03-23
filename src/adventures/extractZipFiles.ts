import { progress } from "@clack/prompts";
import { extractAllFromArchiveAsync } from "../utility/zip";
import type { AdventureFn } from "./models";

export const runExtractZipFilesAdventureAsync: AdventureFn<
  [string, string, string[]]
> = async (sourcePath, targetPath, zipFiles) => {
  if (Math.random() < 2) {
    // TODO Remove
    return "success";
  }

  const extractProgress = progress({ max: zipFiles.length });
  extractProgress.start("Extracting ZIP files...");

  for (const zipFile of zipFiles) {
    extractProgress.message(`Extracting ${zipFile}...`);
    await extractAllFromArchiveAsync(`${sourcePath}/${zipFile}`, targetPath);
    extractProgress.advance(1);
  }

  extractProgress.stop(
    `Extracted ${zipFiles.length} Google Takeout ZIP files to '${targetPath}'.`,
  );

  return "success";
};

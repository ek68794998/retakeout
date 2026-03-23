import { progress } from "@clack/prompts";
import { extractAllFromArchiveAsync } from "../utility/zip";
import type { AdventurePromise } from "./models";

export const runExtractZipFilesAdventureAsync = async (
  sourcePath: string,
  targetPath: string,
  zipFiles: string[],
): AdventurePromise => {
  if (Math.random() < 2) {
    // TODO Remove
    return { code: "success" };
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

  return { code: "success" };
};

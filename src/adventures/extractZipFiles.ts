import { join as joinPath } from "node:path";
import { progress } from "@clack/prompts";
import { formatNumber } from "../utility/number";
import { extractAllFromArchiveAsync } from "../utility/zip";
import type { AdventurePromise } from "./models";

export const runExtractZipFilesAdventureAsync = async (
  sourcePath: string,
  targetPath: string,
  zipFiles: string[],
): AdventurePromise => {
  const extractProgress = progress({ max: zipFiles.length });
  extractProgress.start("Extracting ZIP files");

  for (const zipFile of zipFiles) {
    extractProgress.message(`Extracting ${zipFile}`);
    await extractAllFromArchiveAsync(joinPath(sourcePath, zipFile), targetPath);
    extractProgress.advance(1);
  }

  extractProgress.stop(
    `Extracted ${formatNumber(zipFiles.length)} Google Takeout ZIP files to '${targetPath}'.`,
  );

  return { code: "success" };
};

import { parse as parsePath } from "node:path";
import { crc32 } from "crc";
import { readFileAsync, statAsync, walkDirAsync } from "../utility/fs";
import { PhotoLibraryDirectoryRegex } from "./constants";

interface ErrorReport {
  error: Error;
  filePath: string;
}

interface ProcessedFolder {
  crcsProcessed: string[];
}

interface ProgressReport {
  albums?: number;
  files?: number;
  photoFolders?: number;
}

export const processGooglePhotosTakeoutAsync = async (
  containingDirectory: string,
  reportProgress: (report: ProgressReport) => void,
  reportError: (report: ErrorReport) => void,
) => {
  const albumFolders: string[] = [];
  const photoFolders: string[] = [];

  await walkDirAsync(containingDirectory, async (filePath): Promise<void> => {
    try {
      const pathParts = parsePath(filePath);
      const fileName = pathParts.base;

      if (fileName === "metadata.json") {
        // All albums have a single `metadata.json` file.
        albumFolders.push(pathParts.dir);
        reportProgress({ albums: 1 });
        return;
      }

      const fileStats = await statAsync(filePath);

      if (fileStats.isDirectory()) {
        if (PhotoLibraryDirectoryRegex.exec(fileName)) {
          photoFolders.push(filePath);
          reportProgress({ photoFolders: 1 });
        }
        return;
      }

      // Fall through: Anything that is not a directory or a metadata JSON file.
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      reportError({ error, filePath });
    }
  });

  const crcs: string[] = [];

  for (const albumFolder of albumFolders) {
    const { crcsProcessed } = await processFolderAsync(
      albumFolder,
      true,
      new Set(crcs),
      reportProgress,
      reportError,
    );
    crcs.push(...crcsProcessed);
  }

  for (const photoFolder of photoFolders) {
    const { crcsProcessed } = await processFolderAsync(
      photoFolder,
      false,
      new Set(crcs),
      reportProgress,
      reportError,
    );
    crcs.push(...crcsProcessed);
  }
};

const getCrc = (fileContent: string): string => crc32(fileContent).toString(16);

const processFolderAsync = async (
  folderPath: string,
  _isAlbum: boolean, // TODO Needed?
  skipCrcs: Set<string>,
  reportProgress: (report: ProgressReport) => void,
  reportError: (report: ErrorReport) => void,
): Promise<ProcessedFolder> => {
  const crcsProcessed: string[] = [];

  await walkDirAsync(folderPath, async (filePath): Promise<void> => {
    try {
      const fileContent = await readFileAsync(filePath, "utf8");
      const fileCrc = getCrc(fileContent);

      if (skipCrcs.has(fileCrc)) {
        return;
      }

      // TODO Process the file, extract the JSON, and update the EXIF.

      crcsProcessed.push(fileCrc);
      reportProgress({ files: 1 });
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      reportError({ error, filePath });
    }
  });

  return { crcsProcessed };
};

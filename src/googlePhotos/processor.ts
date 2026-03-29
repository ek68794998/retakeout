import { join as joinPath, parse as parsePath } from "node:path";
import { toError } from "../utility/error";
import { writeExifDataAsync } from "../utility/exif";
import { statAsync, walkDirAsync } from "../utility/fs";
import type { Reporter } from "../utility/telemetry";
import { AlbumMetadataFileName, PhotoLibraryDirectoryRegex } from "./constants";
import { generateExifData } from "./helpers";
import type { FirstMatchLogic, GoogleTakeoutFileGroup } from "./models";
import { readTakeoutFolderAsync } from "./readers";

export const processGooglePhotosTakeoutAsync = async (
  containingDirectory: string,
  reporter: Reporter,
  options: { firstMatchLogic: FirstMatchLogic; timeZone: string },
) => {
  const { firstMatchLogic, timeZone } = options;

  const albumFolders: string[] = [];
  const photoFolders: string[] = [];

  try {
    await walkDirAsync(containingDirectory, async (filePath): Promise<void> => {
      try {
        const pathParts = parsePath(filePath);
        const fileName = pathParts.base;

        if (fileName === AlbumMetadataFileName) {
          // All albums have a single metadata file.
          albumFolders.push(pathParts.dir);
          reporter.progress({ albums: 1 });
          return;
        }

        const fileStats = await statAsync(filePath);

        if (fileStats.isDirectory()) {
          if (PhotoLibraryDirectoryRegex.exec(fileName)) {
            photoFolders.push(filePath);
            reporter.progress({ photoFolders: 1 });
          }
          return;
        }

        // Fall through: Anything that is not a directory or a metadata JSON file.
      } catch (e) {
        const error = toError(e, `Error processing file '${filePath}'`);
        reporter.error({ error, filePath });
      }
    });

    const folderPaths = [...albumFolders, ...photoFolders];
    const warnings: string[] = [];

    for (const folderPath of folderPaths) {
      const readResult = await readTakeoutFolderAsync(
        folderPath,
        firstMatchLogic,
      );

      await Promise.all(
        readResult.fileGroups.map((fg) =>
          commitMetadataToExifAsync(fg, folderPath, timeZone),
        ),
      );

      reporter.progress({ files: readResult.fileGroups.length });
      warnings.push(...readResult.warnings);
    }

    for (const warning of warnings) {
      reporter.warning({ message: warning });
    }
  } catch (e) {
    const error = toError(e);
    reporter.error({ error, filePath: "(unknown)" });
  }
};

const commitMetadataToExifAsync = async (
  fileGroup: GoogleTakeoutFileGroup,
  folderPath: string,
  timeZone: string,
) => {
  const originalFileName = fileGroup.originalMedia.fileNameInfo.fileName;
  const editedFileName = fileGroup.editedMedia?.fileNameInfo.fileName;

  const exifDataToWrite = generateExifData(fileGroup, timeZone);

  for (const fileName of [originalFileName, editedFileName]) {
    if (!fileName) {
      continue;
    }

    const filePath = joinPath(folderPath, fileName);
    await writeExifDataAsync(filePath, exifDataToWrite);
  }
};

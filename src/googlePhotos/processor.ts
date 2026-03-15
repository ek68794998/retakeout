import {
  basename as baseName,
  join as joinPath,
  parse as parsePath,
} from "node:path";
import { crc32 } from "crc";
import {
  existsAsync,
  readDirAsync,
  readFileAsync,
  statAsync,
  walkDirAsync,
} from "../utility/fs";
import { Reporter } from "../utility/telemetry";
import { AlbumMetadataFileName, PhotoLibraryDirectoryRegex } from "./constants";
import { getCompressedFileNamePairs, getIsPhotoEditedAsync } from "./helpers";
import {
  googlePhotosTakeoutAlbumMetadataSchema,
  googlePhotosTakeoutMetadataSchema,
} from "./models";

interface ProcessedFolder {
  crcsProcessed: string[];
}

export const processGooglePhotosTakeoutAsync = async (
  containingDirectory: string,
  reporter: Reporter,
) => {
  const albumFolders: string[] = [];
  const photoFolders: string[] = [];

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
      const error = e instanceof Error ? e : new Error(String(e));
      reporter.error({ error, filePath });
    }
  });

  const crcs: string[] = [];

  for (const albumFolder of albumFolders) {
    const { crcsProcessed } = await processFolderAsync(
      albumFolder,
      new Set(crcs),
      reporter,
    );
    crcs.push(...crcsProcessed);
  }

  for (const photoFolder of photoFolders) {
    const { crcsProcessed } = await processFolderAsync(
      photoFolder,
      new Set(crcs),
      reporter,
    );
    crcs.push(...crcsProcessed);
  }
};

const getCrc = (fileContent: string | Buffer): string =>
  crc32(fileContent).toString(16);

const processFolderAsync = async (
  folderPath: string,
  _skipCrcs: Set<string>, // TODO
  reporter: Reporter,
): Promise<ProcessedFolder> => {
  const photoMetadataPairs: [string, string][] = [];

  const fileNames = await readDirAsync(folderPath);
  let albumName = baseName(folderPath);

  for (const fileName of fileNames) {
    const filePath = joinPath(folderPath, fileName);
    try {
      const getJsonContentAsync = async (): Promise<unknown> => {
        const fileContent = await readFileAsync(filePath, "utf8");
        return JSON.parse(fileContent);
      };

      // CASE: Matched metadata filename.
      // THEREFORE: It is an album metadata file.
      if (fileName === AlbumMetadataFileName) {
        const jsonContent = await getJsonContentAsync();
        const metadata =
          googlePhotosTakeoutAlbumMetadataSchema.parse(jsonContent);
        albumName = metadata.title;
        continue;
      }

      // CASE: Not a JSON file or a metadata file.
      // THEREFORE: It is a photo file.
      if (!fileName.endsWith(".json")) {
        const existingIndex = photoMetadataPairs.findIndex(
          (pair) => pair[0] === fileName,
        );

        let shouldAddNewEntry = false;

        if (existingIndex === -1) {
          const isEdited = await getIsPhotoEditedAsync(filePath);
          shouldAddNewEntry = !isEdited;
        }

        if (shouldAddNewEntry) {
          photoMetadataPairs.push([fileName, ""]);
        }

        continue;
      }

      // CASE: A JSON file that is not a metadata file.
      // THEREFORE: It is a photo metadata file.
      const jsonContent = await getJsonContentAsync();
      const metadata = googlePhotosTakeoutMetadataSchema.parse(jsonContent);
      const metadataTitle = metadata.title;

      const expectedPhotoFilePath = joinPath(folderPath, metadataTitle);
      const photoFileName = (await existsAsync(expectedPhotoFilePath))
        ? metadataTitle
        : "";

      const existingIndex = photoFileName
        ? photoMetadataPairs.findIndex((pair) => pair[0] === photoFileName)
        : -1;

      if (existingIndex !== -1) {
        photoMetadataPairs[existingIndex][1] = fileName;
      } else {
        photoMetadataPairs.push([photoFileName, fileName]);
      }

      reporter.progress({ files: 1 });
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      reporter.error({ error, filePath });
    }
  }

  /*
   * Google Takeout's filename truncation reduces a filename's length (not including extension)
   * to 51 characters minus the length of the extension (e.g., for ".jpg", the max length is 47).
   * Once truncated, if there are filename conflicts, a disambiguation number (e.g., "(1)") is
   * added. However, this process is done separately for photo and metadata files, meaning that
   * a (1) on a photo and a (1) on a metadata file may refer to different images. To confound
   * this further, metadata files only track the *original* filename, not the truncated name.
   *
   * This raises the possibility of an unsolvable situation.
   * To illustrate, imagine the max file length is 5 instead of 47.
   *
   * We have 3 image files: VacationAustralia.jpg, VacationBrussels.jpg, VacationVietnam.jpg
   * These are truncated to: Vacat.jpg, Vacat(1).jpg, Vacat(2).jpg
   *
   * However, one of the three is missing a metadata (.json) file. This leaves us with the
   * following truncated metadata files: Vaca.json, Vaca(1).json
   *
   * Even if the two metadata files point to, say, VacationAustralia.jpg and VacationVietnam.jpg,
   * we do not know which of the truncated image file names these map to since there is no data
   * remaining about VacationBrussels.jpg. Therefore, we cannot determine which metadata file is
   * missing.
   *
   * We handle this here by just greedily taking metadata files and associating them with photos.
   * If we run out of metadata files (i.e., there are fewer metadata files than photos), we trace
   * a warning for the user to check this manually afterward.
   */
  const compressedPhotoMetadataPairs =
    getCompressedFileNamePairs(photoMetadataPairs);

  const crcsProcessed: string[] = [];
  let photoCount = 0;
  let metadataCount = 0;

  for (const [p, m] of compressedPhotoMetadataPairs) {
    if (p) {
      const filePath = joinPath(folderPath, p);
      const fileContent = await readFileAsync(filePath);
      const fileCrc = getCrc(fileContent);
      crcsProcessed.push(fileCrc);

      photoCount++;
    }

    if (m) {
      metadataCount++;
    }
  }

  if (metadataCount !== photoCount) {
    reporter.warning({
      message: `Found mismatching metadata count for album '${albumName}' (${metadataCount} metadata files, ${photoCount} photos). Some photos may be missing metadata.`,
    });
  }

  return { crcsProcessed };
};

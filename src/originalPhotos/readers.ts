import { basename } from "node:path";
import { DateTime } from "luxon";
import { statAsync, walkDirAsync } from "../utility/fs";
import { isSupportedMediaFile } from "./helpers";
import type { OriginalMediaFile } from "./models";

export const indexOriginalPhotosAsync = async (
  containingDirectory: string,
): Promise<OriginalMediaFile[]> => {
  const files: OriginalMediaFile[] = [];

  await walkDirAsync(containingDirectory, async (filePath) => {
    const isMedia = isSupportedMediaFile(filePath);

    if (!isMedia) {
      return;
    }

    let createdTime: DateTime | undefined;
    let modifiedTime: DateTime | undefined;

    try {
      const fileStats = await statAsync(filePath);

      if (fileStats.isDirectory()) {
        return;
      }

      createdTime = DateTime.fromMillis(fileStats.birthtimeMs);
      modifiedTime = DateTime.fromMillis(fileStats.mtimeMs);
    } catch (e) {
      console.error(e);
    }

    files.push({
      createdTime,
      modifiedTime,
      name: basename(filePath),
      path: filePath,
    });
  });

  return files;
};

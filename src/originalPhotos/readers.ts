import { basename } from "node:path";
import { DateTime } from "luxon";
import { toError } from "../utility/error";
import { statAsync, walkDirAsync } from "../utility/fs";
import { fslog } from "../utility/fslog";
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
      const error = toError(e);
      fslog.error(`Error indexing file ${filePath}: ${error.message}`);
      return;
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

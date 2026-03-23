import { statAsync, walkDirAsync } from "../utility/fs";
import { isSupportedMediaFile } from "./helpers";
import type { OriginalMediaFile } from "./models";

export const indexOriginalPhotosAsync = async (
  containingDirectory: string,
): Promise<OriginalMediaFile[]> => {
  const files: OriginalMediaFile[] = [];

  await walkDirAsync(containingDirectory, async (filePath) => {
    if (!isSupportedMediaFile(filePath)) {
      return;
    }

    const fileStats = await statAsync(filePath);

    if (fileStats.isDirectory()) {
      return;
    }

    files.push({ path: filePath });
  });

  return files;
};

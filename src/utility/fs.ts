import fs, { promises } from "node:fs";
import util from "node:util";

export const existsAsync = util.promisify(fs.exists);
export const mkdirAsync = promises.mkdir;
export const mkdtempAsync = promises.mkdtemp;
export const lstatAsync = promises.lstat;
export const renameAsync = promises.rename;
export const readDirAsync = promises.readdir;
export const readFileAsync = promises.readFile;
export const rmAsync = promises.rm;
export const statAsync = promises.stat;
export const writeFileAsync = promises.writeFile;
export const unlinkAsync = promises.unlink;
export const utimesAsync = promises.utimes;

export const walkDirAsync = async (
  dirPath: string,
  onFile: (filePath: string) => Promise<void>,
  onError?: (error: unknown) => void,
): Promise<string[]> => {
  const results: string[] = [];
  let entries: fs.Dirent[];

  try {
    entries = await readDirAsync(dirPath, {
      recursive: true,
      withFileTypes: true,
    });
  } catch (e) {
    onError?.(e);
    return results;
  }

  for (const entry of entries) {
    const fullPath = `${dirPath}/${entry.name}`;
    try {
      await onFile(fullPath);
    } catch (e) {
      onError?.(e);
    }
  }

  return results;
};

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
  callback: (filePath: string) => Promise<void>,
): Promise<string[]> => {
  const results: string[] = [];
  const entries = await readDirAsync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = `${dirPath}/${entry.name}`;
    if (entry.isDirectory()) {
      const nested = await walkDirAsync(fullPath, callback);
      results.push(...nested);
    } else {
      await callback(fullPath);
      results.push(fullPath);
    }
  }
  return results;
};

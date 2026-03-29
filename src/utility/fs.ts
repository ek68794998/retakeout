import fs, { promises } from "node:fs";
import { join as joinPath } from "node:path";
import util from "node:util";
import { getOs } from "./os";

export const copyFileAsync = promises.copyFile;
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

const windowsReservedNames = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i;

export const isValidFolderName = (name: string, os = getOs()): boolean => {
  if (name.length === 0 || name.length > 255) {
    return false;
  }

  if (os === "windows") {
    if (
      /[\\/:*?"<>|]/.test(name) ||
      name.endsWith(".") ||
      name.endsWith(" ") ||
      windowsReservedNames.test(name)
    ) {
      return false;
    }
  } else if (os === "mac") {
    if (/[/:\0]/.test(name)) {
      return false;
    }
  } else {
    if (name.includes("/") || name.includes("\0")) {
      return false;
    }
  }

  return true;
};

export const walkDirAsync = async (
  dirPath: string,
  onFile: (filePath: string) => Promise<void>,
  onError?: (error: unknown) => void,
): Promise<string[]> => {
  const results: string[] = [];

  let entries: fs.Dirent[];
  try {
    entries = await readDirAsync(dirPath, { withFileTypes: true });
  } catch (e) {
    onError?.(e);
    return results;
  }

  for (const entry of entries) {
    const fullPath = joinPath(dirPath, entry.name);
    if (entry.isDirectory()) {
      const subResults = await walkDirAsync(fullPath, onFile, onError);
      results.push(...subResults);
    } else {
      try {
        await onFile(fullPath);
        results.push(fullPath);
      } catch (e) {
        onError?.(e);
      }
    }
  }

  return results;
};

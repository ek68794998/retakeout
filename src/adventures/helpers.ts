import { join } from "node:path";
import { getOs } from "../utility/os";

export const getRootDirectory = (): string => {
  const currentOs = getOs();
  return currentOs === "windows" ? "C:\\" : "~/";
};

export const getExtractTakeoutToPath = (rootDirectory: string): string =>
  join(rootDirectory, "retakeout");

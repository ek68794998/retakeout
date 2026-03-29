import os from "node:os";
import { isCancel, outro } from "@clack/prompts";
import { path } from "../prompts/path";
import { getRootDirectory } from "./helpers";
import type { AdventurePromise } from "./models";

export const runLocateOriginalsAdventureAsync = async (): AdventurePromise<{
  originalsFolderPath: string;
}> => {
  const root = getRootDirectory();
  const pathResult = await path({
    directory: true,
    initialValue: os.homedir(),
    message:
      "Directory containing your photo originals (it's okay if they're in subfolders):",
    root,
  });

  if (isCancel(pathResult)) {
    outro("Aborted.");
    return { code: "cancelled" };
  }

  return { code: "success", originalsFolderPath: pathResult };
};

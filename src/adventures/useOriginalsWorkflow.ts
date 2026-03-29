import { runCopyOriginalsAdventureAsync } from "./copyOriginals";
import { runDeleteTakeoutMediaAdventureAsync } from "./deleteTakeoutMedia";
import { runIndexOriginalsAdventureAsync } from "./indexOriginals";
import { runIndexTakeoutAdventureAsync } from "./indexTakeout";
import { runMatchOriginalsAdventureAsync } from "./matchOriginals";
import type { AdventurePromise } from "./models";

export const runUseOriginalsWorkflowAdventureAsync = async (
  originalsFolder: string,
  takeoutFolder: string,
): AdventurePromise => {
  const { code: indexTakeoutResultCode, metadataFiles } =
    await runIndexTakeoutAdventureAsync(takeoutFolder);

  if (indexTakeoutResultCode !== "success") {
    return { code: indexTakeoutResultCode };
  }

  const { code: indexOriginalsResultCode, originalFileMap } =
    await runIndexOriginalsAdventureAsync(originalsFolder);

  if (indexOriginalsResultCode !== "success") {
    return { code: indexOriginalsResultCode };
  }

  const { code: matchResultCode, takeoutMediaFilesWithExactMatch } =
    await runMatchOriginalsAdventureAsync(metadataFiles, originalFileMap);

  if (matchResultCode !== "success") {
    return { code: matchResultCode };
  }

  const { code: deleteTakeoutMediaResultCode } =
    await runDeleteTakeoutMediaAdventureAsync(
      takeoutFolder,
      takeoutMediaFilesWithExactMatch,
    );

  if (deleteTakeoutMediaResultCode !== "success") {
    return { code: deleteTakeoutMediaResultCode };
  }

  const { code: copyResultCode } = await runCopyOriginalsAdventureAsync(
    metadataFiles,
    originalFileMap,
  );

  if (copyResultCode !== "success") {
    return { code: copyResultCode };
  }

  return { code: "success" };
};

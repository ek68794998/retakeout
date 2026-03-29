import { isCancel, log, outro, select } from "@clack/prompts";
import type { AdventurePromise } from "./models";

export const runResolveOriginalsDuplicatesAdventureAsync = async (
  duplicateFileNames: string[],
): AdventurePromise => {
  let message = `There are multiple copies of the following referenced media files, each with a different checksum:`;

  duplicateFileNames.sort();
  for (const mediaFileName of duplicateFileNames) {
    message += `\n  - ${mediaFileName}`;
  }

  log.warning(message);

  const howToResolveDuplicates = await select({
    message: "How would you like to handle these duplicates?",
    options: [
      {
        label:
          "Use the first duplicate found (best if the originals contain copies)",
        value: "useFirst",
      },
      {
        label: "Cancel the operation (avoids any data loss)",
        value: "abort",
      },
    ],
  });

  if (isCancel(howToResolveDuplicates) || howToResolveDuplicates === "abort") {
    outro("Aborting.");
    return { code: "cancelled" };
  }

  return { code: "success" };
};

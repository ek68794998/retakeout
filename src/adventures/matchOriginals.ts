import { log, outro, progress } from "@clack/prompts";
import type { GoogleTakeoutMetadataFile } from "../googlePhotos/models";
import type { OriginalMediaFile } from "../originalPhotos/models";
import { getImagePerceptualHashAsync } from "../utility/image";
import { formatNumber } from "../utility/number";
import type { AdventurePromise } from "./models";
import { runResolveOriginalsDuplicatesAdventureAsync } from "./resolveOriginalsDuplicates";

export const runMatchOriginalsAdventureAsync = async (
  metadataFiles: GoogleTakeoutMetadataFile[],
  originalFileMap: Record<string, OriginalMediaFile[]>,
): AdventurePromise<{
  takeoutMediaFilesWithExactMatch: string[];
}> => {
  const takeoutMediaFilesMappedToOriginal: string[] = [];
  const takeoutMediaFilesMappedToOriginalWithDuplicate: string[] = [];
  const takeoutMediaFilesWithExactMatch: string[] = [];
  const takeoutMediaFilesWithNoOriginalOrExactMatch: string[] = [];

  const matchingSpinner = progress({
    max: metadataFiles.length,
  });
  matchingSpinner.start(
    "Finding best media matches for Takeout metadata files",
  );

  for (const metadataFile of metadataFiles) {
    matchingSpinner.advance(1);

    const fileName = metadataFile.data.title;
    const originalFiles = originalFileMap[fileName];

    if (metadataFile.hasExactFileNameMatch) {
      matchingSpinner.message(
        `Found exact file match in Takeout for ${fileName}`,
      );
      takeoutMediaFilesWithExactMatch.push(fileName);
      continue;
    }

    if (originalFiles) {
      if (originalFiles.length > 1) {
        matchingSpinner.message(
          `Found multiple matches for ${fileName}; checking image contents`,
        );

        const crcs = new Set<string>();

        for (const originalFile of originalFiles) {
          const crc = await getImagePerceptualHashAsync(originalFile.path, {
            threshold: 2,
          });
          crcs.add(crc);
        }

        if (crcs.size > 1) {
          matchingSpinner.message(
            `Found ${formatNumber(crcs.size)} file matches for ${fileName}`,
          );
          takeoutMediaFilesMappedToOriginalWithDuplicate.push(fileName);
          continue;
        }
      }

      matchingSpinner.message(
        `Found single original file match for ${fileName}`,
      );
      takeoutMediaFilesMappedToOriginal.push(fileName);
      continue;
    }

    matchingSpinner.message(`Unable to find any match for ${fileName}`);
    takeoutMediaFilesWithNoOriginalOrExactMatch.push(fileName);
  }

  matchingSpinner.stop("Finished matching metadata files to media");

  const logMessages = [
    "Metadata files in the Google Takeout directory were able to be linked to media as follows:",
    takeoutMediaFilesWithExactMatch.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesWithExactMatch.length)} cleanly match a Takeout file name in the same folder.`,
    takeoutMediaFilesMappedToOriginal.length > 0 &&
      `  ✓ ${formatNumber(takeoutMediaFilesMappedToOriginal.length)} cleanly match an original file name.`,
    takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0 &&
      `  ⚠ ${formatNumber(takeoutMediaFilesMappedToOriginalWithDuplicate.length)} match an original file name, but which has multiple copies with different checksums.`,
    takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0 &&
      `  ✗ ${formatNumber(takeoutMediaFilesWithNoOriginalOrExactMatch.length)} match neither an original nor a Takeout file name cleanly.`,
  ];

  log.info(logMessages.filter(Boolean).join("\n"));

  if (takeoutMediaFilesWithNoOriginalOrExactMatch.length > 0) {
    let message = `The following media files are referenced but no matching file was found:`;

    takeoutMediaFilesWithNoOriginalOrExactMatch.sort();
    for (const mediaFileName of takeoutMediaFilesWithNoOriginalOrExactMatch) {
      message += `\n  - ${mediaFileName}`;
    }

    log.error(message);

    outro(
      "Linking of metadata files to originals cannot proceed, as it would lead to data loss.",
    );
    return { code: "unexpectedErrors" };
  }

  if (takeoutMediaFilesMappedToOriginalWithDuplicate.length > 0) {
    const { code: resolveResultCode } =
      await runResolveOriginalsDuplicatesAdventureAsync(
        takeoutMediaFilesMappedToOriginalWithDuplicate,
      );

    if (resolveResultCode !== "success") {
      return { code: resolveResultCode };
    }
  }

  return { code: "success", takeoutMediaFilesWithExactMatch };
};

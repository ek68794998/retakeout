import z from "zod";
import { runCommandAsync } from "./shell.js";

const exifDataSchema = z.object({
  /* eslint-disable @typescript-eslint/naming-convention */
  DateTime: z.string().optional(),
  DateTimeDigitized: z.string().optional(),
  DateTimeOriginal: z.string().optional(),
  Software: z.string().optional(),
  /* eslint-enable @typescript-eslint/naming-convention */
});

export type ExifData = z.infer<typeof exifDataSchema>;

export const getExifDataAsync = async (
  filePath: string,
): Promise<ExifData | undefined> => {
  const fieldsToExtract = Object.keys(exifDataSchema.shape);
  const result = await runCommandAsync(
    `exiftool -json -${fieldsToExtract.join(" -")} "${filePath}"`,
  );

  if (result.exitCode !== 0) {
    return undefined;
  }

  const parsed: unknown = JSON.parse(result.stdout);
  const [first] = z.array(exifDataSchema).parse(parsed);

  return first;
};

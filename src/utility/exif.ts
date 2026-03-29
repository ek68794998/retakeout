import type { DateTime } from "luxon";
import z from "zod";
import { entriesOf } from "./object.js";
import { runCommandWithArgsAsync } from "./shell.js";

const coercedString = z
  .union([z.string(), z.number(), z.boolean()])
  .transform((v) => String(v))
  .optional();

const exifDataSchema = z.object({
  /* eslint-disable @typescript-eslint/naming-convention */
  DateTime: z.string().optional(), // When the image or its metadata was last modified.
  DateTimeDigitized: z.string().optional(), // When the image was converted to digital form.
  DateTimeOriginal: z.string().optional(), // When the shutter was pressed.
  GPSLatitude: z.number().optional(),
  GPSLongitude: z.number().optional(),
  ImageDescription: z.string().optional(),
  OffsetTime: z.string().optional(),
  OffsetTimeDigitized: z.string().optional(),
  OffsetTimeOriginal: z.string().optional(),
  Software: coercedString, // Some systems apply 'Software' as a number even though this is against the EXIF spec.
  Subject: z.array(z.string()).optional().catch(undefined), // Some systems apply 'Subject' as a number even though this is against the EXIF spec.
  /* eslint-enable @typescript-eslint/naming-convention */
});

export type ExifData = z.infer<typeof exifDataSchema>;

export const formatExifDateTime = (dateTime: DateTime): string =>
  dateTime.toFormat("yyyy:MM:dd' 'HH:mm:ss");

export const formatExifOffset = (offsetMinutes: number): string => {
  const sign = offsetMinutes < 0 ? "-" : "+";
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60)
    .toString()
    .padStart(2, "0");
  const minutes = (abs % 60).toString().padStart(2, "0");

  return `${sign}${hours}:${minutes}`;
};

export const readExifDataAsync = async (
  filePath: string,
): Promise<ExifData | undefined> => {
  const fieldsToExtract = Object.entries(exifDataSchema.shape).map(
    ([key, field]) => {
      const inner = field instanceof z.ZodOptional ? field.unwrap() : field;
      return inner instanceof z.ZodNumber ? `${key}#` : key;
    },
  );
  const result = await runCommandWithArgsAsync("exiftool", [
    "-json",
    ...fieldsToExtract.map((f) => `-${f}`),
    filePath,
  ]);

  if (result.exitCode !== 0) {
    return undefined;
  }

  try {
    const parsed: unknown = JSON.parse(result.stdout);
    const [first] = z.array(exifDataSchema).parse(parsed);

    return first;
  } catch (e) {
    throw new Error(`Unable to read EXIF data from ${filePath}: ${String(e)}`);
  }
};

export const writeExifDataAsync = async (
  filePath: string,
  data: Partial<ExifData>,
): Promise<boolean> => {
  const fieldArgs = entriesOf(data)
    .filter(([, value]) => value !== undefined)
    .flatMap(([key, value]) =>
      Array.isArray(value)
        ? value.map((v) => `-${key}=${v}`)
        : [`-${key}=${value}`],
    );

  const result = await runCommandWithArgsAsync("exiftool", [
    "-overwrite_original_in_place",
    ...fieldArgs,
    filePath,
  ]);

  return result.exitCode === 0;
};

import { fromEntries } from "../utility/object";

const exitCodeValues = [
  "success", // Must be 0.
  "cancelled",
  "unexpectedErrors",
  "exifNotInstalled",
] as const;

export const ExitCodes = fromEntries(
  exitCodeValues.map((code, i) => [code, i]),
);

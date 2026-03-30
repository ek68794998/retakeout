export const ExitCodes = {
  cancelled: 1,
  exifNotInstalled: 3,
  success: 0, // Must be 0.
  unexpectedErrors: 2,
} as const;

export type ExitCode = keyof typeof ExitCodes;

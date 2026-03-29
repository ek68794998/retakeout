export type Os = "windows" | "mac" | "linux";

export const getOs = (): Os =>
  process.platform.startsWith("win")
    ? "windows"
    : process.platform.startsWith("darwin")
      ? "mac"
      : "linux";

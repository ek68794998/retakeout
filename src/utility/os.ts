export const getOs = (): "windows" | "mac" | "linux" =>
  process.platform.startsWith("win")
    ? "windows"
    : process.platform.startsWith("darwin")
      ? "mac"
      : "linux";

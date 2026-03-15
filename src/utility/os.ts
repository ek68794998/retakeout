export const getOs = (): "windows" | "mac" | "linux" => {
  return process.platform.startsWith("win")
    ? "windows"
    : process.platform.startsWith("darwin")
      ? "mac"
      : "linux";
};

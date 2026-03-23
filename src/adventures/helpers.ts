import { getOs } from "../utility/os";

export const getRootDirectory = (): string => {
  const currentOs = getOs();
  return currentOs === "windows" ? "C:\\" : "~/";
};

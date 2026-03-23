import { parse as parsePath } from "node:path";
import { SupportedMediaTypes } from "./constants";

export const isSupportedMediaFile = (filePath: string): boolean => {
  const { ext } = parsePath(filePath);
  const extType = ext.replace(/^\./, "").toLowerCase();

  return SupportedMediaTypes.has(extType);
};

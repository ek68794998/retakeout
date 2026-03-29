import { crc32 } from "crc";

export const getCrcHash = (fileContent: string | Buffer): string =>
  crc32(fileContent).toString(16).padStart(8, "0");

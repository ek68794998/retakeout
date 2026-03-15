import { async as ZipAsync } from "node-stream-zip";

export const extractAllFromArchiveAsync = async (
  sourcePath: string,
  targetPath: string,
): Promise<void> => {
  const zip = new ZipAsync({ file: sourcePath });
  await zip.extract(null, targetPath);
  await zip.close();
};

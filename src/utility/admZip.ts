import AdmZip from "adm-zip";

export const extractAllFromArchiveAsync = (
  zip: AdmZip,
  targetPath: string,
  overwrite: boolean,
): Promise<void> =>
  new Promise((resolve, reject): void => {
    zip.extractAllToAsync(targetPath, overwrite, undefined, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });

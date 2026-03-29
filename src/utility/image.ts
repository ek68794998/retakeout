import sharp from "sharp";
import { getCrcHash } from "./file";
import { invariant } from "./invariant";

export const getImagePerceptualHashAsync = async (
  filePath: string,
  options: { sensitivity?: number; threshold?: number } = {},
): Promise<string> => {
  const { sensitivity = 1, threshold = 0 } = options;

  const stride = 9 * sensitivity;

  const { data } = await sharp(filePath)
    .resize(stride, 8 * sensitivity, { fit: "fill" })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let hash = 0n;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const i = row * stride + col * sensitivity;
      const dataA = data[i];
      const dataB = data[i + sensitivity];

      invariant(dataA !== undefined);
      invariant(dataB !== undefined);

      if (dataA - dataB > threshold) {
        hash |= 1n << BigInt(row * 8 + col);
      }
    }
  }

  return hash.toString(16).padStart(16, "0");
};

export const getImagePixelHashAsync = async (
  filePath: string,
): Promise<string> => {
  const buffer = await sharp(filePath).raw().toBuffer();
  return getCrcHash(buffer);
};

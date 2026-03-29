export const SupportedMediaTypes = new Set([
  // Pulled from: https://www.picbackman.com/tips-tricks/what-type-of-files-are-supported-by-google-photos/

  // Photos
  "jpg", // The most common image format, widely supported by digital cameras and smartphones.
  "jpeg", // Alternative spelling of 'jpg'.
  "heif", // High Efficiency Image Format, a modern image format supported by Google Photos.
  "heic", // Alternative of 'heif'.
  "png", // Another popular image format known for its lossless compression and transparency support.
  "gif", // Animated images that can add a touch of creativity to your photo collection.
  "webp", // Google's own image format designed for efficient web storage and sharing.
  "bmp", // Bitmap image format, widely supported but not as efficient as WebP.

  // Videos
  "mp4", // A widely recognized video format compatible with most devices and browsers.
  "mov", // Commonly used by Apple devices, this format is also supported by Google Photos.
  "avi", // Although less common, Google Photos can handle this format.
  "mkv", // Known for its high-quality video and audio, MKV files are also accepted.

  // RAW Files
  "dng", // Google Photos can store and display Digital Negative (DNG) files, favored by professional photographers.
  "cr2", // Canon's RAW file format.
  "nef", // Nikon's RAW file format.
  "arw", // Sony's RAW file format.
]);

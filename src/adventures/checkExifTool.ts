import { note, outro } from "@clack/prompts";
import { whichAsync } from "../utility/shell";
import type { AdventurePromise } from "./models";

export const runCheckExifToolAdventureAsync = async (): AdventurePromise => {
  const exiftoolPath = await whichAsync("exiftool");

  if (!exiftoolPath) {
    note(
      "Please install it from the following link, and ensure it is added to your PATH.\nhttps://exiftool.org/install.html",
      "Unable to find exiftool",
    );
    outro("Unable to continue.");
    return { code: "exifNotInstalled" };
  }

  note(`Using exiftool from: ${exiftoolPath}`, "Found exiftool");

  return { code: "success" };
};

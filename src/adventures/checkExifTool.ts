import { note, outro } from "@clack/prompts";
import { commandExistsAsync } from "../utility/shell";
import type { AdventurePromise } from "./models";

export const runCheckExifToolAdventureAsync = async (): AdventurePromise => {
  const exiftoolInstalled = await commandExistsAsync("exiftool");

  if (!exiftoolInstalled) {
    note(
      "Please install it from the following link, and ensure it is added to your PATH.\nhttps://exiftool.org/install.html",
      "Exiftool is not installed",
    );
    outro("Unable to continue.");
    return { code: "exifNotInstalled" };
  }

  return { code: "success" };
};

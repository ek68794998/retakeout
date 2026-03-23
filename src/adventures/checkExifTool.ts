import { note, outro } from "@clack/prompts";
import { commandExistsAsync } from "../utility/shell";
import type { AdventureFn } from "./models";

export const runCheckExifToolAdventureAsync: AdventureFn<[]> = async () => {
  const exiftoolInstalled = await commandExistsAsync("exiftool");

  if (!exiftoolInstalled) {
    note(
      "Please install it from the following link, and ensure it is added to your PATH.\nhttps://exiftool.org/install.html",
      "Exiftool is not installed",
    );
    outro("Unable to continue.");
    return "exifNotInstalled";
  }

  return "success";
};

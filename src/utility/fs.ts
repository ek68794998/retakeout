import * as fs from "node:fs";
import * as fsPromises from "node:fs/promises";

const fsExtended = {
  ...fs,
  ...fsPromises,
};

export default fsExtended;

import type { DateTime } from "luxon";

export interface OriginalMediaFile {
  createdTime?: DateTime;
  modifiedTime?: DateTime;
  name: string;
  path: string;
}

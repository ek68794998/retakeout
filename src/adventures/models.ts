import type { ExitCodes } from "../constants/exitCodes";

export type AdventurePromise<T extends object = object> = Promise<
  | (T & { code: "success" })
  | (Partial<T> & { code: Exclude<keyof typeof ExitCodes, "success"> })
>;

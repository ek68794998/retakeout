import type { ExitCodes } from "../constants/exitCodes";

export type AdventurePromise<T extends object = object> = Promise<
  T & { code: keyof typeof ExitCodes }
>;

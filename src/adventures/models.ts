import type { ExitCodes } from "../constants/exitCodes";

export type AdventureFn<TArgs extends unknown[] = unknown[]> = (
  ...args: TArgs
) => Promise<keyof typeof ExitCodes>;

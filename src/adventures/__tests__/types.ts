/* eslint-disable @typescript-eslint/no-explicit-any */
// biome-ignore lint/suspicious/noExplicitAny: This is taken verbatim from TypeScript's own definition of Parameters<T>.
export type MockAdventure<T extends (...args: any[]) => any> = (
  ...args: Parameters<T>
) => ReturnType<T>;
/* eslint-enable @typescript-eslint/no-explicit-any */

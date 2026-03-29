export const mockPartialAsCompleteObject = <T>(partial: Partial<T>): T =>
  ({ ...partial }) as T; // eslint-disable-line @typescript-eslint/consistent-type-assertions

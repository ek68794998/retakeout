export const entriesOf = <T extends object>(obj: T): [keyof T, T[keyof T]][] =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  Object.entries(obj) as [keyof T, T[keyof T]][];

export const keysOf = <T extends object>(obj: T): (keyof T)[] =>
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  Object.keys(obj) as (keyof T)[];

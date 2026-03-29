export const unreachable = (never: never): never => {
  // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
  throw new Error(`Unreachable: ${never}`);
};

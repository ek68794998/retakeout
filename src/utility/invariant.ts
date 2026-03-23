type Failure = string | Error;

export type InvariantAssertion = (value: unknown) => asserts value;

export type InvariantAssertionWithMessage = (
  value: unknown,
  failure?: Failure | (() => Failure),
) => asserts value;

export const invariant: InvariantAssertionWithMessage = (
  value,
  failure,
): asserts value => {
  if (value === false || value === null || value === undefined) {
    const failureOutput = typeof failure === "function" ? failure() : failure;

    if (typeof failureOutput === "string" || !failureOutput) {
      throw new Error(failureOutput || `Assertion failed on value '${value}'.`);
    }

    throw failureOutput;
  }
};

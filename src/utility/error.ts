export const toError = (e: unknown, context?: string): Error => {
  if (e instanceof Error) {
    if (context) {
      e.message = `${context}: ${e.message}`;
    }

    return e;
  }

  let stringRepresentation: string;

  if (
    typeof e === "string" ||
    typeof e === "number" ||
    typeof e === "bigint" ||
    typeof e === "boolean" ||
    typeof e === "symbol"
  ) {
    stringRepresentation = String(e);
  } else if (typeof e === "undefined") {
    stringRepresentation = "Unknown error";
  } else {
    stringRepresentation = JSON.stringify(e);
  }

  if (context) {
    stringRepresentation = `${context}: ${stringRepresentation}`;
  }

  return new Error(stringRepresentation);
};

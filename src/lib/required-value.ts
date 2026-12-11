/** Narrow a required indexed value while retaining strict array access checks. */
export function requireValue<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("A required game value is missing");
  return value;
}
/**
 * Input sanitization utilities for user-provided values.
 * Prevents injection of unsafe strings into DSL structures.
 */

/** Strip HTML/script tags from string values */
export function sanitizeString(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

/** Parse a user-input value to its correct type (string, number, boolean) */
export function parseTypedValue(raw: string): string | number | boolean {
  const trimmed = raw.trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  // Only parse as number if it's a valid finite number and not empty
  if (trimmed !== "" && !isNaN(Number(trimmed)) && isFinite(Number(trimmed))) {
    return Number(trimmed);
  }
  return raw; // Preserve original string (including empty)
}

/** Sanitize a field path — only allow alphanumeric, dots, underscores */
export function sanitizeFieldPath(field: string): string {
  return field.replace(/[^a-zA-Z0-9._]/g, "");
}

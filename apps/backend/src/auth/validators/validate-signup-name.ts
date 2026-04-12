export const validateSignupName = (name?: string): string | null => {
  if (!name) {
    return null;
  }

  const trimmed = name.trim();

  if (!trimmed) {
    return null;
  }

  return trimmed;
};

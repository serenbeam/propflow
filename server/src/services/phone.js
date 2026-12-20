export const PHONE_REGEX = /^62[0-9]{6,13}$/;

export function isValidPhone(input) {
  return typeof input === 'string' && PHONE_REGEX.test(input.trim());
}

// D-22 / C-2: no automatic conversion. A valid input is already digit-only
// `62...`, so normalization is identity for valid inputs.
export function normalizePhone(input) {
  return typeof input === 'string' ? input.trim() : input;
}

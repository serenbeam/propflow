// Client-side phone validation (non-authoritative; the backend is the single
// source of truth per D-22 / C-2).
export const PHONE_PLACEHOLDER = '6281234567890';
export const PHONE_REGEX = /^62[0-9]{6,13}$/;

export function isValidPhone(input: string): boolean {
  return PHONE_REGEX.test(input.trim());
}

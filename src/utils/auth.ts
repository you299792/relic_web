import type { User } from '@supabase/supabase-js';

export const MIN_PASSWORD_LENGTH = 8;

const PASSWORD_SYMBOLS = "!@#$%^&*()_+-=[]{};':\"\\|<>?,./`~";
export const PASSWORD_REQUIREMENTS_MESSAGE =
  `Password must be at least ${MIN_PASSWORD_LENGTH} characters and include an uppercase letter, a number, and a special character.`;

export interface PasswordRequirements {
  length: boolean;
  uppercase: boolean;
  number: boolean;
  special: boolean;
}

export function getPasswordRequirements(password: string): PasswordRequirements {
  const characters = Array.from(password);
  return {
    length: characters.length >= MIN_PASSWORD_LENGTH,
    uppercase: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: characters.some((character) => PASSWORD_SYMBOLS.includes(character)),
  };
}

export function validatePassword(password: string): string | null {
  const requirements = getPasswordRequirements(password);
  return Object.values(requirements).every(Boolean) ? null : PASSWORD_REQUIREMENTS_MESSAGE;
}

/** False for an account that has only ever signed in with Google. */
export function hasPassword(user: User): boolean {
  return !!user.user_metadata?.has_password || !!user.identities?.some((i) => i.provider === 'email');
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** What to call someone: the name they gave, the one from Google, or their email. */
export const displayName = (user?: User | null): string =>
  String(user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.email || '');

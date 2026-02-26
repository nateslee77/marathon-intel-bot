// Allowed characters: letters, digits, space, underscore, dot, hash, hyphen
const VALID_PATTERN = /^[a-zA-Z0-9 _.#-]{1,64}$/;

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePlayerName(name: string): ValidationResult {
  if (!name || name.trim().length === 0) {
    return { valid: false, error: 'Player name cannot be empty.' };
  }

  if (name.length > 64) {
    return { valid: false, error: 'Player name is too long (max 64 characters).' };
  }

  if (!VALID_PATTERN.test(name)) {
    return {
      valid: false,
      error: 'Invalid characters in player name. Only letters, numbers, spaces, and `_.#-` are allowed.',
    };
  }

  if (!name.includes('#')) {
    return {
      valid: false,
      error: 'Player name must include a `#` tag — e.g. `sushi#1234`',
    };
  }

  return { valid: true };
}

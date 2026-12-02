import type { RedactionResult } from './types.js';

export function stripControlChars(input: string): string {
  // Preserve printable chars, newline (\n), carriage return (\r), and tab (\t)
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

export function passesLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (Number.isNaN(digit)) return false;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return digits.length >= 13 && digits.length <= 19 && sum % 10 === 0;
}

export function redactSecrets(input: string): RedactionResult {
  let redacted = input;
  const reasons: string[] = [];

  // 1. Password / passcode / pwd key-value patterns
  const passwordRegex = /\b(password|passcode|pwd)\s*([:=]|is)\s*([^\s,;]+)/gi;
  if (passwordRegex.test(redacted)) {
    reasons.push('password');
    redacted = redacted.replace(passwordRegex, '$1$2 [REDACTED]');
  }

  // 2. OTP / PIN / verification code values (4-8 digits)
  const otpRegex = /\b(otp|pin|verification code|security code|passcode)\s*([:=]|is)?\s*(\d{4,8})\b/gi;
  if (otpRegex.test(redacted)) {
    reasons.push('OTP/PIN code');
    redacted = redacted.replace(otpRegex, '$1 [REDACTED]');
  }

  // 3. Luhn-valid payment card numbers (13-19 digits, optional spaces/hyphens)
  const cardCandidateRegex = /\b(?:\d[ -]*?){13,19}\b/g;
  redacted = redacted.replace(cardCandidateRegex, (match) => {
    const digits = match.replace(/[ -]/g, '');
    if (digits.length >= 13 && digits.length <= 19 && passesLuhn(digits)) {
      if (!reasons.includes('payment card number')) {
        reasons.push('payment card number');
      }
      return '[REDACTED_CARD]';
    }
    return match;
  });

  return {
    redacted,
    hadRedactions: reasons.length > 0,
    reasons,
  };
}

export function defangText(input: string): string {
  // Defang http(s):// URLs and javascript:/data: schemes so nothing is clickable or executable
  return input
    .replace(/\bhttps?:\/\/([^\s<>"{}|\\^`[\]]+)/gi, (full, rest: string) => {
      const scheme = full.slice(0, 5).toLowerCase() === 'https' ? 'hxxps://' : 'hxxp://';
      // Replace dots in host/path with [.] to prevent auto-linking
      const slashIdx = rest.indexOf('/');
      const host = slashIdx === -1 ? rest : rest.slice(0, slashIdx);
      const tail = slashIdx === -1 ? '' : rest.slice(slashIdx);
      return `${scheme}${host.replace(/\./g, '[.]')}${tail}`;
    })
    .replace(/\b(javascript|data):/gi, '$1[:]');
}

export function makeExcerpt(text: string, maxLength = 200): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 3)}...`;
}

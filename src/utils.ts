// Generate random alphanumeric string for email prefixes
export function generateRandomEmailPrefix(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const array = new Uint8Array(12);
  crypto.getRandomValues(array);
  for (let i = 0; i < 12; i++) {
    result += chars[array[i] % chars.length];
  }
  return result;
}

// Generate UUID v4
export function generateUUID(): string {
  return crypto.randomUUID();
}

// Generate secure token
export function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Get current timestamp in seconds
export function getCurrentTimestamp(): number {
  return Math.floor(Date.now() / 1000);
}

// Calculate expiration timestamp based on TTL days.
// ttlDays = 0 means keep forever, so the email gets no expiry (NULL).
// Invalid/negative values fall back to the 30-day default instead of
// expiring mail immediately.
export function calculateExpirationTimestamp(ttlDays: number): number | null {
  if (ttlDays === 0) return null;
  const days = Number.isFinite(ttlDays) && ttlDays > 0 ? ttlDays : 30;
  return getCurrentTimestamp() + days * 24 * 60 * 60;
}

// Validate email format
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
}

// Validate email prefix (username part)
export function isValidEmailPrefix(prefix: string): boolean {
  // Allow alphanumeric, dots, hyphens, underscores
  const prefixRegex = /^[a-zA-Z0-9._-]{1,64}$/;
  return prefixRegex.test(prefix);
}

import { sanitizeHtml } from './sanitizer';

// Format email response (remove sensitive data)
// Sanitizes html_body to prevent XSS from malicious emails
export function formatEmailForResponse(email: any) {
  return {
    id: email.id,
    from_address: email.from_address,
    to_address: email.to_address,
    subject: email.subject,
    text_body: email.body_text,
    html_body: sanitizeHtml(email.body_html),
    received_at: email.received_at,
    expires_at: email.expires_at,
    is_read: email.is_read || 0,
  };
}

// Format user response (remove sensitive data)
export function formatUserForResponse(user: any) {
  return {
    id: user.id,
    is_admin: user.is_admin,
    is_banned: user.is_banned,
    created_at: user.created_at,
  };
}

/**
 * Truncate raw email buffer to maxBytes to avoid D1 100KB row limit.
 * Returns original buffer if already within limit.
 */
export function truncateRawEmail(buffer: Uint8Array, maxBytes = 90000): Uint8Array {
  if (buffer.length <= maxBytes) return buffer;
  console.warn(`[EMAIL] raw_email truncated from ${buffer.length} to ${maxBytes} bytes`);
  return buffer.slice(0, maxBytes);
}

/**
 * Strict email validation for send endpoint.
 * More permissive than isValidEmail (allows longer local parts).
 */
export function isValidEmailStrict(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  if (email.length > 254) return false;
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email);
}

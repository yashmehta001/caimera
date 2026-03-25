'use client';

const USER_ID_KEY = 'caimera_user_id';
const USERNAME_KEY = 'caimera_nickname';

export function getStoredUserId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(USER_ID_KEY);
}

export function getStoredUsername(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(USERNAME_KEY);
}

export function saveIdentity(userId: string, username: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_ID_KEY, userId);
  localStorage.setItem(USERNAME_KEY, username);
}

export function clearIdentity(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(USERNAME_KEY);
}

export function getOrCreateUserId(): string {
  if (typeof window === 'undefined') return '';
  const existing = getStoredUserId();
  if (existing) return existing;
  const newId = generateUUID();
  localStorage.setItem(USER_ID_KEY, newId);
  return newId;
}

function generateUUID(): string {
  // crypto.randomUUID is only available in secure contexts (HTTPS / localhost).
  // crypto.getRandomValues works everywhere, including plain HTTP on a public IP.
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant bits
  return [...bytes]
    .map((b, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0'))
    .join('');
}

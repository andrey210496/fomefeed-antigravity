import DOMPurify from 'dompurify';

// ============================================================
// Input Sanitization - Anti XSS
// ============================================================
export function sanitizeText(input: string): string {
  if (!input) return '';
  return DOMPurify.sanitize(input.trim(), {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
}

export function sanitizeHtml(input: string): string {
  if (!input) return '';
  return DOMPurify.sanitize(input.trim(), {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'br', 'p'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
}

// ============================================================
// Input Validation
// ============================================================
export function isValidEmail(email: string): boolean {
  const re = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return re.test(email) && email.length <= 254;
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length >= 10 && cleaned.length <= 15;
}

export function isStrongPassword(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (password.length < 8) errors.push('Mínimo 8 caracteres');
  if (!/[A-Z]/.test(password)) errors.push('Uma letra maiúscula');
  if (!/[a-z]/.test(password)) errors.push('Uma letra minúscula');
  if (!/[0-9]/.test(password)) errors.push('Um número');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Um caractere especial');
  return { valid: errors.length === 0, errors };
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && slug.length <= 50;
}

export function sanitizeSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50);
}

// ============================================================
// Rate Limiting (Client-side)
// ============================================================
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  action: string,
  maxAttempts: number = 5,
  windowMs: number = 60000
): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(action);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(action, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxAttempts) {
    return false;
  }

  entry.count += 1;
  return true;
}

// ============================================================
// CSRF Token
// ============================================================
export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// ============================================================
// Content validation
// ============================================================
export function validateCaption(caption: string): string | null {
  if (caption.length > 2200) return 'Legenda muito longa. Máximo 2200 caracteres.';
  if (containsSuspiciousContent(caption)) return 'Conteúdo não permitido detectado.';
  return null;
}

export function validateComment(comment: string): string | null {
  if (!comment.trim()) return 'Comentário não pode estar vazio.';
  if (comment.length > 500) return 'Comentário muito longo. Máximo 500 caracteres.';
  if (containsSuspiciousContent(comment)) return 'Conteúdo não permitido detectado.';
  return null;
}

function containsSuspiciousContent(text: string): boolean {
  const patterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /data:text\/html/i,
    /vbscript:/i,
    /expression\s*\(/i,
  ];
  return patterns.some((pattern) => pattern.test(text));
}

// ============================================================
// Secure data handling
// ============================================================
export function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!name || !domain) return '***@***.***';
  const masked = name.length > 2 ? name[0] + '***' + name[name.length - 1] : '***';
  return `${masked}@${domain}`;
}

export function maskPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length < 10) return '(**) *****-****';
  return `(${cleaned.substring(0, 2)}) *****-${cleaned.substring(cleaned.length - 4)}`;
}

// ============================================================
// File name sanitization
// ============================================================
export function sanitizeFileName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .substring(0, 100);
}

export function generateUniqueFileName(originalName: string): string {
  const ext = originalName.split('.').pop() || '';
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${timestamp}_${random}.${ext}`;
}

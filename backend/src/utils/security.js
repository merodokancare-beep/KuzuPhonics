const crypto = require('crypto');
const fs = require('fs');

// ==============================================================================
// KUZU PHONICS: SECURITY UTILITIES (CERT-In / OWASP Hardening)
// ==============================================================================

// 1. Server-side JWT Revocation Store (jti -> exp timestamp in ms)
const revokedTokens = new Map();

function revokeToken(jti, expSeconds) {
  if (!jti) return;
  const expiresAt = expSeconds ? expSeconds * 1000 : Date.now() + 2 * 60 * 60 * 1000;
  revokedTokens.set(jti, expiresAt);
}

function isTokenRevoked(jti) {
  if (!jti) return false;
  const exp = revokedTokens.get(jti);
  if (!exp) return false;
  if (Date.now() > exp) {
    revokedTokens.delete(jti);
    return false;
  }
  return true;
}

// Periodically prune expired revoked tokens (unref so tests exit cleanly)
const pruneTimer = setInterval(() => {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (now > exp) revokedTokens.delete(jti);
  }
}, 10 * 60 * 1000);
if (pruneTimer.unref) pruneTimer.unref();

// 2. Account Lockout Protection (Brute-Force Mitigation)
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const failedLoginMap = new Map();

function checkAccountLockout(key) {
  const entry = failedLoginMap.get(key);
  if (!entry) return { locked: false, remainingMs: 0 };
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) {
    return { locked: true, remainingMs: entry.lockedUntil - Date.now() };
  }
  if (entry.lockedUntil && Date.now() >= entry.lockedUntil) {
    failedLoginMap.delete(key);
  }
  return { locked: false, remainingMs: 0 };
}

function recordFailedLogin(key) {
  const now = Date.now();
  const entry = failedLoginMap.get(key) || { count: 0, firstAttempt: now, lockedUntil: null };
  // Reset window after 15 min
  if (now - entry.firstAttempt > LOCKOUT_DURATION_MS) {
    entry.count = 0;
    entry.firstAttempt = now;
    entry.lockedUntil = null;
  }
  entry.count += 1;
  if (entry.count >= MAX_FAILED_LOGINS) {
    entry.lockedUntil = now + LOCKOUT_DURATION_MS;
  }
  failedLoginMap.set(key, entry);
  return entry;
}

function clearFailedLogins(key) {
  failedLoginMap.delete(key);
}

// 3. Password Policy Validation (CERT-In / NIC Standard)
function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return { valid: false, message: 'Password must be between 8 and 128 characters.' };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      message: 'Password must include uppercase, lowercase, a digit, and a special character.'
    };
  }
  return { valid: true };
}

// 4. Generate cryptographically secure random temporary password
function generateSecureTempPassword() {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const specials = '@#$%!&*';
  const all = upper + lower + digits + specials;
  const bytes = crypto.randomBytes(12);
  let pwd =
    upper[bytes[0] % upper.length] +
    lower[bytes[1] % lower.length] +
    digits[bytes[2] % digits.length] +
    specials[bytes[3] % specials.length];
  for (let i = 4; i < 12; i++) {
    pwd += all[bytes[i] % all.length];
  }
  return pwd;
}

// 5. CSV Formula Injection Neutralizer (OWASP CSV Injection)
function sanitizeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  let str = String(value).replace(/\r\n|\r|\n/g, ' ');
  // Neutralize Excel/Calc formula triggers (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

// 6. Media Upload Magic-Byte Validation (Prevents extension/MIME spoofing & XSS uploads)
const ALLOWED_MEDIA_MIMES = new Map([
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/quicktime', '.mov'],
  ['audio/mpeg', '.mp3'],
  ['audio/mp3', '.mp3'],
  ['audio/wav', '.wav'],
  ['audio/x-wav', '.wav'],
  ['audio/wave', '.wav'],
  ['audio/ogg', '.ogg'],
  ['audio/webm', '.webm'],
  ['audio/mp4', '.m4a'],
  ['audio/x-m4a', '.m4a'],
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp']
]);

function verifyMediaMagicBytes(filePath) {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    if (bytesRead < 4) return false;

    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
    // RIFF (WAV or WebP): 52 49 46 46 ... (WAVE or WEBP)
    if (
      buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      bytesRead >= 12 &&
      (buf.slice(8, 12).toString('ascii') === 'WAVE' || buf.slice(8, 12).toString('ascii') === 'WEBP')
    ) return true;
    // MP4 / MOV / M4A (ISO Base Media): "ftyp" at offset 4
    if (bytesRead >= 8 && buf.slice(4, 8).toString('ascii') === 'ftyp') return true;
    // WebM / Matroska EBML: 1A 45 DF A3
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return true;
    // OGG: "OggS"
    if (buf.slice(0, 4).toString('ascii') === 'OggS') return true;
    // MP3: "ID3" or frame sync FF FB / FF F3 / FF F2
    if (
      buf.slice(0, 3).toString('ascii') === 'ID3' ||
      (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
    ) return true;

    return false;
  } catch (err) {
    return false;
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch (_) {}
    }
  }
}

// 7. Strip sensitive keys from any user object before sending over API
function sanitizeUserObject(user) {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
}

module.exports = {
  revokeToken,
  isTokenRevoked,
  checkAccountLockout,
  recordFailedLogin,
  clearFailedLogins,
  validatePasswordStrength,
  generateSecureTempPassword,
  sanitizeCsvCell,
  ALLOWED_MEDIA_MIMES,
  verifyMediaMagicBytes,
  sanitizeUserObject
};

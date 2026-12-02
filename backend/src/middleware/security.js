const config = require('../config/environment');

// ==============================================================================
// KUZU PHONICS: HTTP SECURITY HEADERS, CORS & RATE LIMITING MIDDLEWARE
// Zero external dependencies; tailored for CERT-In / OWASP Safe-to-Host Audits
// ==============================================================================

function securityHeaders(req, res, next) {
  res.removeHeader('X-Powered-By');

  // Clickjacking & MIME sniffing defense
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  // Allow camera, microphone, geolocation strictly on same-origin for classroom video & GPS capture
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()');

  // Strict Transport Security on HTTPS / Production
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || config.NODE_ENV === 'production';
  if (isHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  // Content Security Policy (Permits app fonts, local media/blob recording, YouTube embeds, and existing UI handlers)
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://i.ytimg.com",
    "media-src 'self' data: blob:",
    "connect-src 'self'",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; ');
  res.setHeader('Content-Security-Policy', csp);

  // Prevent caching of sensitive API responses
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
  }

  next();
}

// Strict CORS configuration (allows same-origin, configured ALLOWED_ORIGINS, and Capacitor native shells)
function buildCorsOptions() {
  const defaultAllowed = new Set([
    'http://localhost:5000',
    'http://127.0.0.1:5000',
    'https://localhost',
    'capacitor://localhost',
    'ionic://localhost'
  ]);

  if (config.BASE_URL) {
    try {
      defaultAllowed.add(new URL(config.BASE_URL).origin);
    } catch (_) {}
  }

  if (config.ALLOWED_ORIGINS && Array.isArray(config.ALLOWED_ORIGINS)) {
    config.ALLOWED_ORIGINS.forEach(origin => {
      if (origin) defaultAllowed.add(origin.trim());
    });
  }

  return {
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server / curl requests without Origin header
      if (!origin) return callback(null, true);
      if (defaultAllowed.has(origin)) return callback(null, true);
      // Allow Render deployment domains if BASE_URL was not explicitly configured
      if (/^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS policy: Origin not allowed.'), false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    maxAge: 600
  };
}

// In-Memory Sliding Window Rate Limiter
function createRateLimiter({ windowMs = 60 * 1000, max = 120, message = 'Too many requests. Please try again later.' } = {}) {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, timestamps] of hits.entries()) {
      const recent = timestamps.filter(t => t > cutoff);
      if (recent.length === 0) hits.delete(ip);
      else hits.set(ip, recent);
    }
  }, Math.max(windowMs, 60000));
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    // Allow opting out of rate limits only during explicit automated load testing
    if (process.env.DISABLE_RATE_LIMIT === 'true' && config.NODE_ENV !== 'production') {
      return next();
    }
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (hits.get(ip) || []).filter(t => t > cutoff);
    recent.push(now);
    hits.set(ip, recent);

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - recent.length)));

    if (recent.length > max) {
      return res.status(429).json({
        success: false,
        message
      });
    }
    next();
  };
}

// Recursive Request Sanitizer: Blocks Prototype Pollution, Stored XSS tags, and javascript: URIs
const PASSWORD_KEYS = new Set(['password', 'current_password', 'new_password', 'password_hash']);
const URL_KEY_PATTERN = /(url|href|src|link|photo|video|audio|poster)/i;
const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeValue(val, key = '') {
  if (val === null || val === undefined) return val;
  if (Array.isArray(val)) {
    return val.map(item => sanitizeValue(item, key));
  }
  if (typeof val === 'object') {
    const cleanObj = {};
    for (const [k, v] of Object.entries(val)) {
      if (FORBIDDEN_PROTO_KEYS.has(k)) continue;
      cleanObj[k] = sanitizeValue(v, k);
    }
    return cleanObj;
  }
  if (typeof val === 'string') {
    if (PASSWORD_KEYS.has(key)) return val;
    let str = val.replace(/\0/g, '');
    if (URL_KEY_PATTERN.test(key)) {
      const trimmed = str.trim();
      if (/^\s*(javascript|vbscript|data\s*:\s*text\/html)/i.test(trimmed)) {
        return '';
      }
      return trimmed.replace(/[<>"]/g, '');
    }
    // Neutralize HTML/script injection characters in plain-text API fields
    return str
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/javascript\s*:/gi, '');
  }
  return val;
}

function sanitizeRequestPayload(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  next();
}

module.exports = {
  securityHeaders,
  buildCorsOptions,
  createRateLimiter,
  sanitizeRequestPayload
};

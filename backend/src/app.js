const express = require('express');
const cors = require('cors');
const path = require('path');
const zlib = require('zlib');
const config = require('./config/environment');
const errorHandler = require('./middleware/errorHandler');
const { authenticateToken, requireRoles } = require('./middleware/auth');
const { securityHeaders, buildCorsOptions, createRateLimiter, sanitizeRequestPayload } = require('./middleware/security');
const { memoryStore, saveStore, resetStore, logAuditEvent, isPostgresConnected } = require('./database/db');

// Module Route Imports
const authRoutes = require('./modules/auth/authRoutes');
const hierarchyRoutes = require('./modules/hierarchy/hierarchyRoutes');
const phonicsRoutes = require('./modules/phonics/phonicsRoutes');
const tasksRoutes = require('./modules/tasks/tasksRoutes');
const submissionsRoutes = require('./modules/submissions/submissionsRoutes');
const verificationsRoutes = require('./modules/verifications/verificationsRoutes');
const visitsRoutes = require('./modules/visits/visitsRoutes');
const schoolsRoutes = require('./modules/schools/schoolsRoutes');
const monitoringRoutes = require('./modules/monitoring/monitoringRoutes');

const app = express();

// Trust single reverse-proxy hop (Render / Nginx / NIC Load Balancer) for accurate req.ip & HTTPS detection
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Global HTTP Security Headers (CERT-In / OWASP)
app.use(securityHeaders);

// ==============================================================================
// HIGH-CONCURRENCY OPTIMIZATION: NATIVE ZLIB HTTP COMPRESSION MIDDLEWARE
// Compresses JSON, JS, CSS, and HTML payloads > 1KB on-the-fly via gzip/deflate
// ==============================================================================
app.use((req, res, next) => {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!acceptEncoding.includes('gzip') && !acceptEncoding.includes('deflate')) {
    return next();
  }

  const originalSend = res.send;
  res.send = function (body) {
    if (res.headersSent || !body) {
      return originalSend.call(this, body);
    }

    const isBuffer = Buffer.isBuffer(body);
    const isString = typeof body === 'string';
    if (!isBuffer && !isString) {
      return originalSend.call(this, body);
    }

    const length = isBuffer ? body.length : Buffer.byteLength(body);
    if (length < 1024) {
      return originalSend.call(this, body);
    }

    const contentType = res.getHeader('Content-Type') || '';
    const isCompressible = /json|text|javascript|css|html|xml/i.test(contentType);
    if (!isCompressible) {
      return originalSend.call(this, body);
    }

    if (acceptEncoding.includes('gzip')) {
      zlib.gzip(body, (err, compressed) => {
        if (err) return originalSend.call(this, body);
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.removeHeader('Content-Length');
        originalSend.call(this, compressed);
      });
    } else if (acceptEncoding.includes('deflate')) {
      zlib.deflate(body, (err, compressed) => {
        if (err) return originalSend.call(this, body);
        res.setHeader('Content-Encoding', 'deflate');
        res.setHeader('Vary', 'Accept-Encoding');
        res.removeHeader('Content-Length');
        originalSend.call(this, compressed);
      });
    } else {
      originalSend.call(this, body);
    }
  };
  next();
});

// Strict CORS & Safe Payload Limits (Media uploads use multipart/form-data via multer)
app.use(cors(buildCorsOptions()));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(sanitizeRequestPayload);

// Global API Rate Limiter (200 requests / minute per IP)
const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 200,
  message: 'Too many API requests from this IP. Please slow down and try again shortly.'
});
app.use('/api/', apiRateLimiter);

// ==============================================================================
// HIGH-PERFORMANCE STATIC CACHING HEADERS
// ==============================================================================
const staticCacheOptions = {
  maxAge: '1d',
  etag: true,
  lastModified: true,
  dotfiles: 'deny',
  setHeaders: (res, filePath) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (/\.(wav|mp3|ogg|aac|mp4|webm|mov|m4a)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (/\.(jpg|jpeg|png|gif|webp|ico)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    } else if (/\.(css|js)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    } else if (/\.html$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    }
  }
};

// Hardened uploads static handler: prevent active content execution (HTML/SVG/JS) even if placed on disk
const uploadStaticOptions = {
  ...staticCacheOptions,
  setHeaders: (res, filePath) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; media-src 'self'; img-src 'self'; sandbox");
    if (!/\.(wav|mp3|ogg|m4a|mp4|webm|mov|jpg|jpeg|png|webp)$/i.test(filePath)) {
      res.setHeader('Content-Disposition', 'attachment');
    }
  }
};

// Serve static assets (uploaded videos, thumbnails, audio)
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads'), uploadStaticOptions));
app.use('/public', express.static(path.join(__dirname, '../public'), uploadStaticOptions));

// Serve Mobile Application client
app.use('/mobile', express.static(path.join(__dirname, '../../mobile-app'), staticCacheOptions));
app.use(express.static(path.join(__dirname, '../../mobile-app'), staticCacheOptions));

// ==============================================================================
// HIGH-CONCURRENCY IN-MEMORY RESPONSE MICRO-CACHE
// ==============================================================================
const { cacheEndpoint } = require('./middleware/cache');

// Minimal Health Endpoint (Avoids disclosing internal runtime/architecture details)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'HEALTHY',
    platform: 'Kuzu Phonics Cloud Platform',
    institution: 'DIET Gangtok, Government of Sikkim',
    storageEngine: isPostgresConnected() ? 'PostgreSQL 16 Relational (25 Normalized Tables)' : 'Local Persistent JSON Store',
    blocksCount: memoryStore.blocks?.length || 33,
    phonemesCount: memoryStore.phonemes_library?.length || 44,
    curriculumsCount: memoryStore.phonics_curriculums?.length || 9,
    tasksCount: memoryStore.phonics_tasks?.length || 9,
    timestamp: new Date().toISOString()
  });
});

// Dynamic Module Discovery Registry (Authenticated)
app.get('/api/v1/system/modules', authenticateToken, cacheEndpoint(60), (req, res) => {
  res.status(200).json({
    success: true,
    modules: memoryStore.system_modules
  });
});

// Toggle plug-and-play module state (Super Admin)
app.put('/api/v1/system/modules/:code', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res) => {
  const code = String(req.params.code || '').toUpperCase();
  const mod = memoryStore.system_modules.find(m => m.module_code === code);
  if (!mod) {
    return res.status(404).json({ success: false, message: `Module ${code} not found.` });
  }
  mod.is_enabled = typeof req.body.is_enabled === 'boolean' ? req.body.is_enabled : !mod.is_enabled;
  saveStore();
  logAuditEvent(req.user.id, 'MODULE_TOGGLED', 'system_modules', code, { is_enabled: mod.is_enabled });
  res.status(200).json({
    success: true,
    message: `Module ${mod.title} is now ${mod.is_enabled ? 'Enabled' : 'Disabled'}.`,
    module: mod
  });
});

// Audit Logs Viewer (Super Admin)
app.get('/api/v1/system/audit-logs', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res) => {
  res.status(200).json({
    success: true,
    count: (memoryStore.audit_logs || []).length,
    logs: (memoryStore.audit_logs || []).slice(0, 100)
  });
});

// Reset Demo Data Store (Super Admin — blocked in hardened production unless ALLOW_DEMO_RESET=true)
app.post('/api/v1/system/reset-demo', authenticateToken, requireRoles(['SUPER_ADMIN']), (req, res) => {
  if (config.NODE_ENV === 'production' && process.env.ALLOW_DEMO_RESET !== 'true') {
    return res.status(403).json({
      success: false,
      message: 'Demo reset endpoint is disabled in production mode.'
    });
  }
  resetStore();
  logAuditEvent(req.user.id, 'DEMO_STORE_RESET', 'system', 'global', {});
  res.status(200).json({
    success: true,
    message: 'Statewide demo database reset to initial DIET Gangtok seed state.'
  });
});

// Mount Domain Modules
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hierarchy', hierarchyRoutes);
app.use('/api/v1/phonics', phonicsRoutes);
app.use('/api/v1/tasks', tasksRoutes);
app.use('/api/v1/submissions', submissionsRoutes);
app.use('/api/v1/verifications', verificationsRoutes);
app.use('/api/v1/visits', visitsRoutes);
app.use('/api/v1/schools', schoolsRoutes);
app.use('/api/v1/monitoring', monitoringRoutes);

// Root API status (no endpoint enumeration map in production)
app.get('/api/v1', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Kuzu Phonics Statewide Platform API (DIET Gangtok, Government of Sikkim)'
  });
});

// 404 Handler (generic message without reflecting raw user path)
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Requested resource not found.'
  });
});

// Central Error Handler
app.use(errorHandler);

module.exports = app;

function errorHandler(err, req, res, next) {
  console.error('[API Error]', err.message);

  // Handle Multer upload validation errors cleanly
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'Uploaded file exceeds the maximum allowed size limit (50 MB).'
    });
  }

  if (err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  if (err.message && err.message.startsWith('CORS policy')) {
    return res.status(403).json({
      success: false,
      message: 'Cross-origin request blocked by security policy.'
    });
  }

  const statusCode = err.statusCode || 500;
  const safeMessage = statusCode >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal Server Error'
    : (err.message || 'Internal Server Error');

  res.status(statusCode).json({
    success: false,
    message: safeMessage
  });
}

module.exports = errorHandler;

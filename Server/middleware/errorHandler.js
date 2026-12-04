const { logger } = require("../utils/logger");

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || err.status || 500;
  const isServerError = statusCode >= 500;

  logger.error(`${err.name || "Error"}: ${err.message || "Unknown error"}`, {
    stack: err.stack,
    path: req.originalUrl || req.path,
    method: req.method,
    statusCode,
  });

  const message = isServerError ? "Internal Server Error" : (err.message || "Request failed");

  res.status(statusCode).json({
    error: message,
    code: err.code || (isServerError ? "INTERNAL_ERROR" : "REQUEST_ERROR"),
  });
};

module.exports = errorHandler;

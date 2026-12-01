class AppError extends Error {
  constructor (message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

class ValidationError extends AppError {
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

class ExternalServiceError extends AppError {
  constructor(message) {
    super(message, 502, 'EXTERNAL_SERVICE_UNAVAILABLE');
  }
}

module.exports = { AppError, ValidationError, ExternalServiceError };
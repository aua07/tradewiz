// analysis/errors.js

class AnalysisError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = 'AnalysisError';
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends AnalysisError {
  constructor(message, details = {}) {
    super(message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

class ApiError extends AnalysisError {
  constructor(message, details = {}) {
    super(message, 'API_ERROR', details);
    this.name = 'ApiError';
  }
}

class DataError extends AnalysisError {
  constructor(message, details = {}) {
    super(message, 'DATA_ERROR', details);
    this.name = 'DataError';
  }
}

module.exports = {
  AnalysisError,
  ValidationError,
  ApiError,
  DataError
};
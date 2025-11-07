export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

export class ApiError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'API_ERROR', details);
    this.name = 'ApiError';
  }
}

export class DataError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'DATA_ERROR', details);
    this.name = 'DataError';
  }
}
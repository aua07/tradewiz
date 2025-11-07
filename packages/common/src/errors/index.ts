export class TradeWizError extends Error {
  code: string;
  status?: number;
  details?: unknown;

  constructor(message: string, code: string, status?: number, details?: unknown) {
    super(message);
    this.name = 'TradeWizError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class ValidationError extends TradeWizError {
  constructor(message: string, details?: unknown) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends TradeWizError {
  constructor(message: string) {
    super(message, 'AUTH_ERROR', 401);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends TradeWizError {
  constructor(message: string) {
    super(message, 'FORBIDDEN', 403);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends TradeWizError {
  constructor(message: string) {
    super(message, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends TradeWizError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends TradeWizError {
  constructor(message: string, retryAfter?: number) {
    super(message, 'RATE_LIMIT', 429, { retryAfter });
    this.name = 'RateLimitError';
  }
}

export class ServiceUnavailableError extends TradeWizError {
  constructor(message: string) {
    super(message, 'SERVICE_UNAVAILABLE', 503);
    this.name = 'ServiceUnavailableError';
  }
}

// Error handling utilities
export function isTradeWizError(error: unknown): error is TradeWizError {
  return error instanceof TradeWizError;
}

export function formatError(error: unknown): { 
  message: string; 
  code: string; 
  status?: number; 
  details?: unknown;
} {
  if (isTradeWizError(error)) {
    return {
      message: error.message,
      code: error.code,
      status: error.status,
      details: error.details
    };
  }
  
  if (error instanceof Error) {
    return {
      message: error.message,
      code: 'UNKNOWN_ERROR',
      status: 500
    };
  }

  return {
    message: String(error),
    code: 'UNKNOWN_ERROR',
    status: 500
  };
}

export function createErrorFromResponse(response: Response): TradeWizError {
  const status = response.status;

  switch (status) {
    case 400:
      return new ValidationError('Invalid request');
    case 401:
      return new AuthenticationError('Unauthorized access');
    case 403:
      return new AuthorizationError('Access forbidden');
    case 404:
      return new NotFoundError('Resource not found');
    case 409:
      return new ConflictError('Resource conflict');
    case 429:
      return new RateLimitError('Rate limit exceeded');
    case 503:
      return new ServiceUnavailableError('Service unavailable');
    default:
      return new TradeWizError('Unknown error occurred', 'UNKNOWN_ERROR', status);
  }
}
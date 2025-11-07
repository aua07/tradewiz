import { ErrorHandler } from '../errorHandler';

describe('Error Handler', () => {
  let errorHandler;

  beforeEach(() => {
    errorHandler = new ErrorHandler();
  });

  describe('API Errors', () => {
    test('handles rate limit errors', () => {
      const error = errorHandler.handleApiError({
        status: 429,
        message: 'Rate limit exceeded'
      });
      
      expect(error).toHaveProperty('type', 'RateLimitError');
      expect(error).toHaveProperty('retryAfter');
      expect(error.isRetryable).toBe(true);
    });

    test('handles authentication errors', () => {
      const error = errorHandler.handleApiError({
        status: 401,
        message: 'Invalid API key'
      });
      
      expect(error).toHaveProperty('type', 'AuthenticationError');
      expect(error.isRetryable).toBe(false);
    });

    test('handles validation errors', () => {
      const error = errorHandler.handleApiError({
        status: 400,
        message: 'Invalid parameters'
      });
      
      expect(error).toHaveProperty('type', 'ValidationError');
      expect(error.isRetryable).toBe(false);
    });
  });

  describe('Analysis Errors', () => {
    test('handles data validation errors', () => {
      const error = errorHandler.handleAnalysisError({
        type: 'validation',
        message: 'Invalid data format'
      });
      
      expect(error).toHaveProperty('type', 'DataValidationError');
      expect(error).toHaveProperty('fixes');
    });

    test('handles computation errors', () => {
      const error = errorHandler.handleAnalysisError({
        type: 'computation',
        message: 'Division by zero'
      });
      
      expect(error).toHaveProperty('type', 'ComputationError');
      expect(error).toHaveProperty('stackTrace');
    });
  });

  describe('Network Errors', () => {
    test('handles timeout errors', () => {
      const error = errorHandler.handleNetworkError({
        type: 'timeout',
        message: 'Request timed out'
      });
      
      expect(error).toHaveProperty('type', 'TimeoutError');
      expect(error.isRetryable).toBe(true);
      expect(error).toHaveProperty('retryStrategy');
    });

    test('handles connection errors', () => {
      const error = errorHandler.handleNetworkError({
        type: 'connection',
        message: 'Connection failed'
      });
      
      expect(error).toHaveProperty('type', 'ConnectionError');
      expect(error.isRetryable).toBe(true);
    });
  });

  describe('Error Recovery', () => {
    test('provides recovery suggestions', () => {
      const error = errorHandler.handleApiError({
        status: 429,
        message: 'Rate limit exceeded'
      });
      
      expect(error.recoverySuggestions).toBeDefined();
      expect(error.recoverySuggestions).toContain('Wait for rate limit reset');
    });

    test('suggests fallback options', () => {
      const error = errorHandler.handleNetworkError({
        type: 'timeout',
        message: 'Request timed out'
      });
      
      expect(error.fallbackOptions).toBeDefined();
      expect(error.fallbackOptions).toContain('Use cached data');
    });
  });

  describe('Error Logging', () => {
    test('logs errors with correct severity', () => {
      const spy = jest.spyOn(console, 'error');
      
      errorHandler.logError({
        type: 'critical',
        message: 'Critical error'
      });
      
      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('CRITICAL'),
        expect.any(Object)
      );
    });

    test('includes error context in logs', () => {
      const spy = jest.spyOn(console, 'error');
      
      errorHandler.logError({
        type: 'validation',
        message: 'Validation failed',
        context: { field: 'date' }
      });
      
      expect(spy).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ context: { field: 'date' } })
      );
    });
  });
});
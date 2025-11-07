import { ValidationError, ApiError, DataError } from '../errors';

describe('Custom Errors', () => {
  describe('ValidationError', () => {
    it('should create error with name and message', () => {
      const error = new ValidationError('Invalid input');
      expect(error.name).toBe('ValidationError');
      expect(error.message).toBe('Invalid input');
    });

    it('should include optional details', () => {
      const details = { field: 'test', value: 123 };
      const error = new ValidationError('Invalid input', details);
      expect(error.details).toEqual(details);
    });
  });

  describe('ApiError', () => {
    it('should create error with name and message', () => {
      const error = new ApiError('API request failed');
      expect(error.name).toBe('ApiError');
      expect(error.message).toBe('API request failed');
    });

    it('should include optional details', () => {
      const details = { status: 404, endpoint: '/test' };
      const error = new ApiError('API request failed', details);
      expect(error.details).toEqual(details);
    });
  });

  describe('DataError', () => {
    it('should create error with name and message', () => {
      const error = new DataError('Data processing failed');
      expect(error.name).toBe('DataError');
      expect(error.message).toBe('Data processing failed');
    });

    it('should include optional details', () => {
      const details = { records: 100, failed: 5 };
      const error = new DataError('Data processing failed', details);
      expect(error.details).toEqual(details);
    });
  });
});
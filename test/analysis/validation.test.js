// test/analysis/validation.test.js
const { validateMasterPassphrase } = require('../../analysis/validation');

describe('Validation Tests', () => {
  describe('Master Passphrase Validation', () => {
    test('should accept valid passphrase', () => {
      const result = validateMasterPassphrase('StrongP@ss123!');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should require minimum length', () => {
      const result = validateMasterPassphrase('Short@1');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase must be at least 12 characters long');
    });

    test('should require lowercase letter', () => {
      const result = validateMasterPassphrase('ALLUPPERCASE@123');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase must contain at least one lowercase letter');
    });

    test('should require uppercase letter', () => {
      const result = validateMasterPassphrase('alllowercase@123');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase must contain at least one uppercase letter');
    });

    test('should require number', () => {
      const result = validateMasterPassphrase('NoNumbersHere@!');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase must contain at least one number');
    });

    test('should require special character', () => {
      const result = validateMasterPassphrase('NoSpecialChars123');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase must contain at least one special character');
    });

    test('should handle missing passphrase', () => {
      const result = validateMasterPassphrase();
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase is required');
    });

    test('should handle non-string input', () => {
      const result = validateMasterPassphrase(123);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase is required');
    });

    test('should handle empty string', () => {
      const result = validateMasterPassphrase('');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Passphrase is required');
    });

    test('should report multiple errors', () => {
      const result = validateMasterPassphrase('weak');
      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(4); // Missing length, uppercase, number, special char
    });

    test('should accept complex passphrase', () => {
      const result = validateMasterPassphrase('VeryStr0ng&ComplexP@ssphrase!123');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should accept passphrase with spaces', () => {
      const result = validateMasterPassphrase('This Is @ Str0ng Passphrase!');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });
});
// analysis/unitConverter.test.js
const { toStandard, UNIT_MAP } = require('./unitConverter');

describe('Unit Converter', () => {
  describe('toStandard', () => {
    // Basic conversions
    test('converts kg to kg correctly', () => {
      expect(toStandard(1, 'kg')).toEqual({ value: 1, unit: 'kg' });
    });

    test('converts g to kg correctly', () => {
      expect(toStandard(1000, 'g')).toEqual({ value: 1, unit: 'kg' });
    });

    // Edge cases - null/undefined
    test('handles null quantity', () => {
      expect(toStandard(null, 'kg')).toBeNull();
    });

    test('handles undefined quantity', () => {
      expect(toStandard(undefined, 'kg')).toBeNull();
    });

    test('handles null unit', () => {
      expect(toStandard(100, null)).toBeNull();
    });

    test('handles undefined unit', () => {
      expect(toStandard(100, undefined)).toBeNull();
    });

    // Edge cases - invalid inputs
    test('handles NaN quantity', () => {
      expect(toStandard(NaN, 'kg')).toBeNull();
    });

    test('handles zero quantity', () => {
      expect(toStandard(0, 'kg')).toEqual({ value: 0, unit: 'kg' });
    });

    test('handles negative quantity', () => {
      expect(toStandard(-1, 'kg')).toEqual({ value: -1, unit: 'kg' });
    });

    test('handles very large numbers', () => {
      expect(toStandard(1e9, 'g')).toEqual({ value: 1e6, unit: 'kg' });
    });

    test('handles very small numbers', () => {
      expect(toStandard(1e-9, 'ton')).toEqual({ value: 1e-6, unit: 'kg' });
    });

    // Case sensitivity
    test('handles uppercase units', () => {
      expect(toStandard(1, 'KG')).toEqual({ value: 1, unit: 'kg' });
    });

    test('handles mixed case units', () => {
      expect(toStandard(1, 'Kg')).toEqual({ value: 1, unit: 'kg' });
    });

    // Invalid units
    test('handles unknown unit', () => {
      expect(toStandard(1, 'unknown')).toBeNull();
    });

    test('handles empty unit string', () => {
      expect(toStandard(1, '')).toBeNull();
    });

    // Special number formats
    test('handles string numbers', () => {
      expect(toStandard('1000', 'g')).toEqual({ value: 1, unit: 'kg' });
    });

    test('handles scientific notation', () => {
      expect(toStandard('1e3', 'g')).toEqual({ value: 1, unit: 'kg' });
    });

    // Decimal precision
    test('handles floating point precision', () => {
      expect(toStandard(1.23456789, 'kg')).toEqual({ value: 1.23456789, unit: 'kg' });
    });
  });
});
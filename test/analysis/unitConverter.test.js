const { toStandard } = require('../../analysis/unitConverter');

describe('Unit Converter', () => {
  test('converts kg to kg', () => {
    expect(toStandard(1, 'kg')).toEqual({ value: 1, unit: 'kg' });
  });

  test('converts g to kg', () => {
    expect(toStandard(1000, 'g')).toEqual({ value: 1, unit: 'kg' });
  });

  test('handles zero values', () => {
    expect(toStandard(0, 'kg')).toEqual({ value: 0, unit: 'kg' });
  });

  test('handles negative values', () => {
    expect(toStandard(-1, 'kg')).toBeNull();
  });

  test('handles invalid units', () => {
    expect(toStandard(1, 'invalid')).toBeNull();
  });

  test('handles undefined inputs', () => {
    expect(toStandard(undefined, undefined)).toBeNull();
  });
});
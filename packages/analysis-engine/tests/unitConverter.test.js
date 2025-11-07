import { UnitConverter } from '../unitConverter';

describe('Unit Converter', () => {
  let converter;

  beforeEach(() => {
    converter = new UnitConverter();
  });

  describe('Weight Conversions', () => {
    test('converts kilograms to pounds', () => {
      expect(converter.convert(1, 'kg', 'lb')).toBeCloseTo(2.20462);
      expect(converter.convert(100, 'kg', 'lb')).toBeCloseTo(220.462);
    });

    test('converts pounds to kilograms', () => {
      expect(converter.convert(1, 'lb', 'kg')).toBeCloseTo(0.453592);
      expect(converter.convert(100, 'lb', 'kg')).toBeCloseTo(45.3592);
    });

    test('converts tons to kilograms', () => {
      expect(converter.convert(1, 'ton', 'kg')).toBe(1000);
      expect(converter.convert(1.5, 'ton', 'kg')).toBe(1500);
    });
  });

  describe('Volume Conversions', () => {
    test('converts liters to gallons', () => {
      expect(converter.convert(1, 'l', 'gal')).toBeCloseTo(0.264172);
      expect(converter.convert(100, 'l', 'gal')).toBeCloseTo(26.4172);
    });

    test('converts gallons to liters', () => {
      expect(converter.convert(1, 'gal', 'l')).toBeCloseTo(3.78541);
      expect(converter.convert(100, 'gal', 'l')).toBeCloseTo(378.541);
    });

    test('converts cubic meters to liters', () => {
      expect(converter.convert(1, 'm3', 'l')).toBe(1000);
      expect(converter.convert(0.5, 'm3', 'l')).toBe(500);
    });
  });

  describe('Length Conversions', () => {
    test('converts meters to feet', () => {
      expect(converter.convert(1, 'm', 'ft')).toBeCloseTo(3.28084);
      expect(converter.convert(100, 'm', 'ft')).toBeCloseTo(328.084);
    });

    test('converts feet to meters', () => {
      expect(converter.convert(1, 'ft', 'm')).toBeCloseTo(0.3048);
      expect(converter.convert(100, 'ft', 'm')).toBeCloseTo(30.48);
    });
  });

  describe('Area Conversions', () => {
    test('converts square meters to square feet', () => {
      expect(converter.convert(1, 'm2', 'ft2')).toBeCloseTo(10.7639);
      expect(converter.convert(100, 'm2', 'ft2')).toBeCloseTo(1076.39);
    });

    test('converts hectares to square meters', () => {
      expect(converter.convert(1, 'ha', 'm2')).toBe(10000);
      expect(converter.convert(0.5, 'ha', 'm2')).toBe(5000);
    });
  });

  describe('Error Handling', () => {
    test('throws error for invalid units', () => {
      expect(() => converter.convert(1, 'invalid', 'kg'))
        .toThrow('Invalid unit: invalid');
      expect(() => converter.convert(1, 'kg', 'invalid'))
        .toThrow('Invalid unit: invalid');
    });

    test('throws error for incompatible units', () => {
      expect(() => converter.convert(1, 'kg', 'm'))
        .toThrow('Incompatible units: cannot convert between weight and length');
    });

    test('throws error for invalid values', () => {
      expect(() => converter.convert(-1, 'kg', 'lb'))
        .toThrow('Invalid value: value must be positive');
      expect(() => converter.convert(NaN, 'kg', 'lb'))
        .toThrow('Invalid value: value must be a number');
    });
  });

  describe('Chain Conversions', () => {
    test('supports chained unit conversions', () => {
      const kgToLbToOz = converter
        .startConversion(1)
        .from('kg')
        .to('lb')
        .to('oz')
        .getValue();
      
      expect(kgToLbToOz).toBeCloseTo(35.274);
    });
  });
});
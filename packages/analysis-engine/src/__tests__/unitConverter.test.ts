import { toStandard } from '../unitConverter';

describe('unitConverter', () => {
  describe('toStandard', () => {
    describe('mass units', () => {
      it('should convert KG units correctly', () => {
        expect(toStandard(1, 'KG')).toEqual({ value: 1, unit: 'KG' });
        expect(toStandard(1, 'KILOGRAM')).toEqual({ value: 1, unit: 'KG' });
        expect(toStandard(1, 'KILOS')).toEqual({ value: 1, unit: 'KG' });
      });

      it('should convert grams to KG', () => {
        expect(toStandard(1000, 'G')).toEqual({ value: 1, unit: 'KG' });
        expect(toStandard(1000, 'GRAM')).toEqual({ value: 1, unit: 'KG' });
        expect(toStandard(1000, 'GR')).toEqual({ value: 1, unit: 'KG' });
      });

      it('should convert tons to KG', () => {
        expect(toStandard(1, 'TON')).toEqual({ value: 1000, unit: 'KG' });
        expect(toStandard(1, 'TONNE')).toEqual({ value: 1000, unit: 'KG' });
        expect(toStandard(1, 'MT')).toEqual({ value: 1000, unit: 'KG' });
      });

      it('should convert pounds to KG', () => {
        expect(toStandard(1, 'LB')).toEqual({ value: 0.45359237, unit: 'KG' });
        expect(toStandard(1, 'POUND')).toEqual({ value: 0.45359237, unit: 'KG' });
      });

      it('should convert ounces to KG', () => {
        expect(toStandard(1, 'OZ')).toEqual({ value: 0.02834952, unit: 'KG' });
        expect(toStandard(1, 'OUNCE')).toEqual({ value: 0.02834952, unit: 'KG' });
      });
    });

    describe('volume units', () => {
      it('should convert cubic meters correctly', () => {
        expect(toStandard(1, 'M3')).toEqual({ value: 1, unit: 'M3' });
        expect(toStandard(1, 'CUBIC METER')).toEqual({ value: 1, unit: 'M3' });
      });

      it('should convert liters to M3', () => {
        expect(toStandard(1000, 'L')).toEqual({ value: 1, unit: 'M3' });
        expect(toStandard(1000, 'LITER')).toEqual({ value: 1, unit: 'M3' });
      });

      it('should convert milliliters to M3', () => {
        expect(toStandard(1000000, 'ML')).toEqual({ value: 1, unit: 'M3' });
        expect(toStandard(1000000, 'MILLILITER')).toEqual({ value: 1, unit: 'M3' });
      });

      it('should convert gallons to M3', () => {
        expect(toStandard(1, 'GAL')).toEqual({ value: 0.003785412, unit: 'M3' });
        expect(toStandard(1, 'GALLON')).toEqual({ value: 0.003785412, unit: 'M3' });
      });
    });

    describe('area units', () => {
      it('should convert square meters correctly', () => {
        expect(toStandard(1, 'M2')).toEqual({ value: 1, unit: 'M2' });
        expect(toStandard(1, 'SQUARE METER')).toEqual({ value: 1, unit: 'M2' });
      });

      it('should convert square feet to M2', () => {
        expect(toStandard(1, 'FT2')).toEqual({ value: 0.09290304, unit: 'M2' });
        expect(toStandard(1, 'SQUARE FOOT')).toEqual({ value: 0.09290304, unit: 'M2' });
      });

      it('should convert square yards to M2', () => {
        expect(toStandard(1, 'YD2')).toEqual({ value: 0.83612736, unit: 'M2' });
        expect(toStandard(1, 'SQUARE YARD')).toEqual({ value: 0.83612736, unit: 'M2' });
      });
    });

    describe('length units', () => {
      it('should convert meters correctly', () => {
        expect(toStandard(1, 'M')).toEqual({ value: 1, unit: 'M' });
        expect(toStandard(1, 'METER')).toEqual({ value: 1, unit: 'M' });
      });

      it('should convert centimeters to M', () => {
        expect(toStandard(100, 'CM')).toEqual({ value: 1, unit: 'M' });
        expect(toStandard(100, 'CENTIMETER')).toEqual({ value: 1, unit: 'M' });
      });

      it('should convert millimeters to M', () => {
        expect(toStandard(1000, 'MM')).toEqual({ value: 1, unit: 'M' });
        expect(toStandard(1000, 'MILLIMETER')).toEqual({ value: 1, unit: 'M' });
      });

      it('should convert kilometers to M', () => {
        expect(toStandard(1, 'KM')).toEqual({ value: 1000, unit: 'M' });
        expect(toStandard(1, 'KILOMETER')).toEqual({ value: 1000, unit: 'M' });
      });

      it('should convert feet to M', () => {
        expect(toStandard(1, 'FT')).toEqual({ value: 0.3048, unit: 'M' });
        expect(toStandard(1, 'FOOT')).toEqual({ value: 0.3048, unit: 'M' });
      });
    });

    describe('count units', () => {
      it('should handle piece counts correctly', () => {
        expect(toStandard(1, 'PCS')).toEqual({ value: 1, unit: 'PCS' });
        expect(toStandard(1, 'PIECE')).toEqual({ value: 1, unit: 'PCS' });
        expect(toStandard(1, 'PIECES')).toEqual({ value: 1, unit: 'PCS' });
      });

      it('should handle other count units', () => {
        expect(toStandard(1, 'UNIT')).toEqual({ value: 1, unit: 'PCS' });
        expect(toStandard(1, 'SET')).toEqual({ value: 1, unit: 'PCS' });
        expect(toStandard(1, 'PACK')).toEqual({ value: 1, unit: 'PCS' });
      });
    });

    describe('error handling', () => {
      it('should handle missing unit', () => {
        expect(toStandard(1)).toBeNull();
      });

      it('should handle unknown units', () => {
        expect(toStandard(1, 'UNKNOWN')).toBeNull();
      });

      it('should handle empty units', () => {
        expect(toStandard(1, '')).toBeNull();
        expect(toStandard(1, 'NIL')).toBeNull();
        expect(toStandard(1, 'NA')).toBeNull();
      });
    });
  });
});
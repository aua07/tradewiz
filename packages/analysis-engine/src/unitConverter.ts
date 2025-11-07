interface StandardizedQuantity {
  value: number;
  unit: string;
}

// Mass conversions to KG
const MASS_TO_KG: Record<string, number> = {
  'KG': 1,
  'GR': 0.001,
  'G': 0.001,
  'GM': 0.001,
  'TON': 1000,
  'MT': 1000,
  'LB': 0.45359237,
  'OZ': 0.02834952,
};

// Volume conversions to M3
const VOL_TO_M3: Record<string, number> = {
  'M3': 1,
  'L': 0.001,
  'LT': 0.001,
  'ML': 0.000001,
  'GAL': 0.003785412,
  'BBL': 0.158987295,
};

// Area conversions to M2
const AREA_TO_M2: Record<string, number> = {
  'M2': 1,
  'SQM': 1,
  'FT2': 0.09290304,
  'YD2': 0.83612736,
};

// Length conversions to M
const LENGTH_TO_M: Record<string, number> = {
  'M': 1,
  'CM': 0.01,
  'MM': 0.001,
  'KM': 1000,
  'FT': 0.3048,
  'YD': 0.9144,
  'IN': 0.0254,
};

// Standard unit mapping
const UNIT_MAP: Record<string, string> = {
  // Mass units
  'KILOGRAM': 'KG',
  'KILOS': 'KG',
  'KILO': 'KG',
  'KGS': 'KG',
  'GRAM': 'G',
  'GRAMS': 'G',
  'TONNE': 'TON',
  'TONNES': 'TON',
  'TONS': 'TON',
  'POUND': 'LB',
  'POUNDS': 'LB',
  'OUNCE': 'OZ',
  'OUNCES': 'OZ',
  // Volume units
  'CUBIC METER': 'M3',
  'CUBIC METRES': 'M3',
  'CUBIC METERS': 'M3',
  'CBM': 'M3',
  'LITER': 'L',
  'LITERS': 'L',
  'LITRE': 'L',
  'LITRES': 'L',
  'MILLILITER': 'ML',
  'MILLILITERS': 'ML',
  'MILLILITRE': 'ML',
  'MILLILITRES': 'ML',
  'GALLON': 'GAL',
  'GALLONS': 'GAL',
  'BARREL': 'BBL',
  'BARRELS': 'BBL',
  // Area units
  'SQUARE METER': 'M2',
  'SQUARE METERS': 'M2',
  'SQUARE METRE': 'M2',
  'SQUARE METRES': 'M2',
  'SQUARE FOOT': 'FT2',
  'SQUARE FEET': 'FT2',
  'SQUARE YARD': 'YD2',
  'SQUARE YARDS': 'YD2',
  // Length units  
  'METER': 'M',
  'METERS': 'M',
  'METRE': 'M',
  'METRES': 'M',
  'CENTIMETER': 'CM',
  'CENTIMETERS': 'CM',
  'CENTIMETRE': 'CM',
  'CENTIMETRES': 'CM',
  'MILLIMETER': 'MM',
  'MILLIMETERS': 'MM',
  'MILLIMETRE': 'MM',
  'MILLIMETRES': 'MM',
  'KILOMETER': 'KM',
  'KILOMETERS': 'KM',
  'KILOMETRE': 'KM',
  'KILOMETRES': 'KM',
  'FOOT': 'FT',
  'FEET': 'FT',
  'YARD': 'YD',
  'YARDS': 'YD',
  'INCH': 'IN',
  'INCHES': 'IN',
  // Count units
  'PIECE': 'PCS',
  'PIECES': 'PCS',
  'PCS': 'PCS',
  'PC': 'PCS',
  'UNIT': 'PCS',
  'UNITS': 'PCS',
  'SET': 'PCS',
  'SETS': 'PCS',
  'PACK': 'PCS',
  'PACKS': 'PCS',
  'PACKAGE': 'PCS',
  'PACKAGES': 'PCS',
  // Other
  'NO QUANTITY': 'NIL',
  'NIL': 'NIL',
  'NA': 'NIL',
  '': 'NIL',
};

export function toStandard(qty: number, unit?: string): StandardizedQuantity | null {
  if (!unit) return null;

  // Normalize and clean unit string
  const cleanUnit = unit.trim().toUpperCase();
  const stdUnit = UNIT_MAP[cleanUnit] || cleanUnit;

  // Already in PCS (count)
  if (stdUnit === 'PCS') {
    return { value: qty, unit: 'PCS' };
  }

  // Handle missing or invalid units
  if (stdUnit === 'NIL') {
    return null;
  }

  // Try mass conversion
  if (MASS_TO_KG[stdUnit]) {
    return {
      value: qty * MASS_TO_KG[stdUnit],
      unit: 'KG',
    };
  }

  // Try volume conversion  
  if (VOL_TO_M3[stdUnit]) {
    return {
      value: qty * VOL_TO_M3[stdUnit],
      unit: 'M3',
    };
  }

  // Try area conversion
  if (AREA_TO_M2[stdUnit]) {
    return {
      value: qty * AREA_TO_M2[stdUnit],
      unit: 'M2',
    };
  }

  // Try length conversion
  if (LENGTH_TO_M[stdUnit]) {
    return {
      value: qty * LENGTH_TO_M[stdUnit],
      unit: 'M',
    };
  }

  // Unknown unit
  return null;
}
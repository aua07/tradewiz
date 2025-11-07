// analysis/unitConverter.js
// Standardize common units to 'kg' or 'piece' or 'm3'

/**
 * Maps input units to their standard form and conversion factors
 * Standard units are: 'kg' for mass, 'piece' for countable items, 'm3' for volume
 */
const UNIT_MAP = {
  // Mass units
  kg: { factor: 1, to: 'kg' },
  g: { factor: 1 / 1000, to: 'kg' },
  gram: { factor: 1 / 1000, to: 'kg' },
  ton: { factor: 1000, to: 'kg' },
  tonne: { factor: 1000, to: 'kg' },
  
  // Volume units
  l: { factor: 1 / 1000, to: 'm3' }, // liters -> cubic meter
  litre: { factor: 1 / 1000, to: 'm3' },
  liter: { factor: 1 / 1000, to: 'm3' },
  'm3': { factor: 1, to: 'm3' },
  
  // Count units
  pcs: { factor: 1, to: 'piece' },
  piece: { factor: 1, to: 'piece' },
  pieces: { factor: 1, to: 'piece' },
  unit: { factor: 1, to: 'piece' },
  units: { factor: 1, to: 'piece' }
};

/**
 * Converts a quantity from one unit to its standard form
 * @param {number|string} quantity - The quantity to convert
 * @param {string} unit - The unit to convert from
 * @returns {Object|null} - { value: number, unit: string } or null if invalid
 */
function toStandard(quantity, unit) {
  // Handle invalid quantity inputs
  if (quantity == null || unit == null) return null;
  
  // Convert string numbers to numeric
  const numericQuantity = Number(quantity);
  if (isNaN(numericQuantity)) return null;
  
  // Handle invalid or empty unit
  if (typeof unit !== 'string' || unit.trim() === '') return null;
  
  // Normalize unit string
  const normalizedUnit = String(unit).toLowerCase().trim();
  const info = UNIT_MAP[normalizedUnit];
  
  // Unknown unit
  if (!info) return null;

  // Special case for zero - use target unit
  if (numericQuantity === 0) {
    return { value: 0, unit: info.to };
  }

  // Calculate converted value
  const convertedValue = numericQuantity * info.factor;
  
  // Handle potential floating point precision issues
  // Round to 8 decimal places for consistent precision
  const value = Number(convertedValue.toFixed(8));
  
  return { value, unit: info.to };
}

/**
 * Gets the list of supported units
 * @returns {string[]} Array of supported unit strings
 */
function getSupportedUnits() {
  return Object.keys(UNIT_MAP);
}

/**
 * Checks if a unit is supported
 * @param {string} unit Unit to check
 * @returns {boolean} True if supported
 */
function isUnitSupported(unit) {
  if (typeof unit !== 'string') return false;
  return !!UNIT_MAP[unit.toLowerCase().trim()];
}

module.exports = { 
  toStandard, 
  UNIT_MAP,
  getSupportedUnits,
  isUnitSupported
};

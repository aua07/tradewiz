// Password strength validation
const hasLowerCase = str => /[a-z]/.test(str);
const hasUpperCase = str => /[A-Z]/.test(str);
const hasNumber = str => /[0-9]/.test(str);
const hasSpecialChar = str => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(str);

/**
 * Validate master passphrase strength
 * Requirements:
 * - Minimum 12 characters
 * - At least one lowercase letter
 * - At least one uppercase letter
 * - At least one number
 * - At least one special character
 * @param {string} passphrase The passphrase to validate
 * @returns {object} Validation result with status and error messages
 */
function validateMasterPassphrase(passphrase) {
  const errors = [];
  
  if (!passphrase || typeof passphrase !== 'string') {
    return {
      isValid: false,
      errors: ['Passphrase is required']
    };
  }

  if (passphrase.length < 12) {
    errors.push('Passphrase must be at least 12 characters long');
  }

  if (!hasLowerCase(passphrase)) {
    errors.push('Passphrase must contain at least one lowercase letter');
  }

  if (!hasUpperCase(passphrase)) {
    errors.push('Passphrase must contain at least one uppercase letter');
  }

  if (!hasNumber(passphrase)) {
    errors.push('Passphrase must contain at least one number');
  }

  if (!hasSpecialChar(passphrase)) {
    errors.push('Passphrase must contain at least one special character');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  validateMasterPassphrase
};
/**
 * Data Validation & Error Handling Utilities
 * 
 * Validates all user input and firmware data against KILIKAWI standards.
 * Provides error messages and automatic corrections where possible.
 */

import {
  DATE_STANDARDS,
  PHONE_STANDARDS,
  GPS_STANDARDS,
  POWER_STANDARDS,
  AREA_STANDARDS,
  LOCATION_STANDARDS,
  NATIONAL_ID_STANDARDS,
  FINANCIAL_STANDARDS,
  VALIDATION_MESSAGES,
} from '@/constants/dataStandards';

export interface ValidationResult {
  isValid: boolean;
  value?: any;
  errors: string[];
  warnings: string[];
  corrected?: boolean;
  originalValue?: any;
}

// ============================================
// DATE VALIDATION & NORMALIZATION
// ============================================
export const validateDate = (date: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  let corrected = false;
  let value = date;

  // Convert to string if needed
  if (date instanceof Date) {
    value = date.toISOString().split('T')[0];
    corrected = true;
  }

  value = String(value).trim();

  // Check format
  if (!DATE_STANDARDS.REGEX.test(value)) {
    errors.push(VALIDATION_MESSAGES.INVALID_DATE);
    return { isValid: false, errors, warnings, corrected, originalValue: date };
  }

  // Validate date logic
  const dateObj = new Date(value);
  if (isNaN(dateObj.getTime())) {
    errors.push(VALIDATION_MESSAGES.INVALID_DATE);
    return { isValid: false, errors, warnings, corrected, originalValue: date };
  }

  // Check if in future
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (dateObj > today) {
    errors.push(VALIDATION_MESSAGES.DATE_IN_FUTURE);
  }

  // Check if too old (>10 years)
  const tooOld = new Date();
  tooOld.setFullYear(tooOld.getFullYear() - 10);
  if (dateObj < tooOld) {
    warnings.push(VALIDATION_MESSAGES.DATE_TOO_OLD);
  }

  return {
    isValid: errors.length === 0,
    value,
    errors,
    warnings,
    corrected,
    originalValue: date,
  };
};

// ============================================
// PHONE NUMBER VALIDATION & NORMALIZATION
// ============================================
export const validatePhone = (phone: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  let corrected = false;

  if (!phone) {
    errors.push(VALIDATION_MESSAGES.INVALID_PHONE);
    return { isValid: false, errors, warnings, originalValue: phone };
  }

  let value = String(phone).trim();

  // Try to normalize
  if (!PHONE_STANDARDS.isValid(value)) {
    errors.push(VALIDATION_MESSAGES.INVALID_PHONE);
    return { isValid: false, errors, warnings, originalValue: phone };
  }

  // Normalize to standard format
  const normalized = PHONE_STANDARDS.normalize(value);
  if (normalized !== value) {
    corrected = true;
  }
  value = normalized;

  return {
    isValid: errors.length === 0,
    value,
    errors,
    warnings,
    corrected,
    originalValue: phone,
  };
};

// ============================================
// GPS VALIDATION & NORMALIZATION
// ============================================
export const validateGPS = (latitude: any, longitude: any, strict = true): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  let corrected = false;

  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);

  // Check if numbers
  if (isNaN(lat) || isNaN(lng)) {
    errors.push('GPS coordinates must be valid numbers');
    return { isValid: false, errors, warnings, originalValue: { latitude, longitude } };
  }

  // Check bounds
  if (!GPS_STANDARDS.isValidLatitude(lat)) {
    errors.push(VALIDATION_MESSAGES.INVALID_LATITUDE);
  }

  if (!GPS_STANDARDS.isValidLongitude(lng)) {
    errors.push(VALIDATION_MESSAGES.INVALID_LONGITUDE);
  }

  // Check if in Kenya
  if (strict && !GPS_STANDARDS.isInKenya(lat, lng)) {
    errors.push(VALIDATION_MESSAGES.GPS_NOT_IN_KENYA);
  }

  const normalized = GPS_STANDARDS.normalize(lat, lng);
  if (normalized.latitude !== lat || normalized.longitude !== lng) {
    corrected = true;
  }

  return {
    isValid: errors.length === 0,
    value: normalized,
    errors,
    warnings,
    corrected,
    originalValue: { latitude, longitude },
  };
};

// ============================================
// POWER CONSUMPTION VALIDATION & ERROR CORRECTION
// ============================================
/**
 * Validates power data from firmware (PCB).
 * If input doesn't conform, attempts to retrieve closest sensible value.
 * This is critical for STM32/SIM808 data that may be corrupted.
 */
export const validatePower = (power: any, firmwareRaw?: number): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  let corrected = false;
  let value = power;

  // Convert to number
  const numPower = parseFloat(power);

  if (isNaN(numPower)) {
    // Try to extract sensible value from corrupted data
    if (firmwareRaw !== undefined) {
      // If we have raw firmware readings, try ADC value conversion
      const estimated = estimatePowerFromADC(firmwareRaw);
      if (estimated !== null) {
        value = estimated;
        corrected = true;
        warnings.push('Power value was corrupted; estimated from raw sensor reading');
      } else {
        errors.push(VALIDATION_MESSAGES.INVALID_POWER);
      }
    } else {
      errors.push(VALIDATION_MESSAGES.INVALID_POWER);
    }
    return { isValid: errors.length === 0, value, errors, warnings, corrected, originalValue: power };
  }

  // Check bounds with warnings for edge cases
  if (numPower < POWER_STANDARDS.MIN_POWER) {
    errors.push(`Power cannot be negative (got ${numPower})`);
  }

  if (numPower > POWER_STANDARDS.MAX_POWER) {
    // Check if it's likely a unit confusion (e.g., watts vs milliwatts)
    if (numPower > POWER_STANDARDS.MAX_POWER && numPower < POWER_STANDARDS.MAX_POWER * 1000) {
      // Might be in milliwatts, convert
      const converted = numPower / 1000;
      if (POWER_STANDARDS.isValid(converted)) {
        value = converted;
        corrected = true;
        warnings.push('Power was in milliwatts; converted to watts');
      }
    } else {
      errors.push(VALIDATION_MESSAGES.POWER_TOO_HIGH);
    }
  }

  // Handle extremely low values (might be sensor noise)
  if (numPower > 0 && numPower < 1 && numPower !== parseFloat(power)) {
    warnings.push('Power value is very low; check sensor calibration');
  }

  // Normalize
  const normalized = POWER_STANDARDS.normalize(Math.max(0, parseFloat(String(value))));

  return {
    isValid: errors.length === 0,
    value: normalized,
    errors,
    warnings,
    corrected,
    originalValue: power,
  };
};

/**
 * Estimate power from raw ADC reading (from STM32)
 * Based on ACS712-5A sensor specs
 */
const estimatePowerFromADC = (adcValue: number): number | null => {
  try {
    // ADC reading to voltage: V = ADC_value * (3.3 / 4096)
    const voltage = adcValue * POWER_STANDARDS.ADC_RESOLUTION;

    // Voltage to current: I = (V - 2.5V) / 0.185V/A
    const current = (voltage - POWER_STANDARDS.CURRENT_SENSOR_OFFSET_V) / (POWER_STANDARDS.CURRENT_SENSOR_MV_PER_A / 1000);

    // Current to power: P = 48V * I
    const power = POWER_STANDARDS.SYSTEM_VOLTAGE * current;

    if (POWER_STANDARDS.isValid(power)) {
      return POWER_STANDARDS.normalize(power);
    }
    return null;
  } catch {
    return null;
  }
};

// ============================================
// AREA VALIDATION & NORMALIZATION
// ============================================
export const validateArea = (area: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  let corrected = false;

  const numArea = parseFloat(area);

  if (isNaN(numArea)) {
    errors.push(VALIDATION_MESSAGES.INVALID_AREA);
    return { isValid: false, errors, warnings, originalValue: area };
  }

  if (numArea < AREA_STANDARDS.MIN_AREA) {
    errors.push(VALIDATION_MESSAGES.AREA_TOO_SMALL);
  }

  if (numArea > AREA_STANDARDS.MAX_AREA) {
    errors.push(VALIDATION_MESSAGES.AREA_TOO_LARGE);
  }

  const normalized = AREA_STANDARDS.normalize(numArea);

  return {
    isValid: errors.length === 0,
    value: normalized,
    errors,
    warnings,
    corrected,
    originalValue: area,
  };
};

// ============================================
// LOCATION VALIDATION (with API lookup)
// ============================================
export const validateLocation = (location: string, apiKey?: string): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!location || location.trim().length < LOCATION_STANDARDS.MIN_LENGTH) {
    errors.push(VALIDATION_MESSAGES.LOCATION_REQUIRED);
    return { isValid: false, errors, warnings, originalValue: location };
  }

  const cleaned = location.trim();

  if (cleaned.length > LOCATION_STANDARDS.MAX_LENGTH) {
    errors.push(VALIDATION_MESSAGES.INVALID_LOCATION);
    return { isValid: false, errors, warnings, originalValue: location };
  }

  // Basic validation: check if county name is valid (can be enhanced with API calls)
  const parts = cleaned.split(',').map((p) => p.trim());
  if (parts.length >= 1) {
    const county = parts[0];
    if (!LOCATION_STANDARDS.isValidCounty(county)) {
      errors.push(`Invalid county: "${county}". Must be a valid Kenya county.`);
    }
  }

  return {
    isValid: errors.length === 0,
    value: cleaned,
    errors,
    warnings,
    originalValue: location,
  };
};

// ============================================
// NATIONAL ID VALIDATION
// ============================================
export const validateNationalId = (id: any): ValidationResult => {
  const errors: string[] = [];
  let corrected = false;

  const strId = String(id).trim();

  if (!NATIONAL_ID_STANDARDS.isValid(strId)) {
    errors.push(VALIDATION_MESSAGES.INVALID_NATIONAL_ID);
    return { isValid: false, errors, warnings: [], originalValue: id };
  }

  return {
    isValid: true,
    value: strId,
    errors,
    warnings: [],
    corrected,
    originalValue: id,
  };
};

// ============================================
// FINANCIAL AMOUNT VALIDATION
// ============================================
export const validateAmount = (amount: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  const numAmount = parseFloat(amount);

  if (isNaN(numAmount)) {
    errors.push(VALIDATION_MESSAGES.INVALID_AMOUNT);
    return { isValid: false, errors, warnings, originalValue: amount };
  }

  if (numAmount < FINANCIAL_STANDARDS.MIN_TRANSACTION || numAmount > FINANCIAL_STANDARDS.MAX_TRANSACTION) {
    errors.push(VALIDATION_MESSAGES.INVALID_AMOUNT);
  }

  const normalized = FINANCIAL_STANDARDS.normalize(numAmount);

  return {
    isValid: errors.length === 0,
    value: normalized,
    errors,
    warnings,
    originalValue: amount,
  };
};

// ============================================
// BATCH VALIDATION (for forms)
// ============================================
export interface FormData {
  [key: string]: any;
}

export interface FormValidationResult {
  isValid: boolean;
  fieldErrors: { [key: string]: string[] };
  fieldWarnings: { [key: string]: string[] };
  corrected: { [key: string]: any };
}

/**
 * Validate entire form data
 * If any field returns errors, form cannot be submitted.
 * Corrected values are stored for user confirmation.
 */
export const validateForm = (data: FormData, schema: { [key: string]: string }): FormValidationResult => {
  const fieldErrors: { [key: string]: string[] } = {};
  const fieldWarnings: { [key: string]: string[] } = {};
  const corrected: { [key: string]: any } = {};

  for (const [field, type] of Object.entries(schema)) {
    if (!(field in data)) continue;

    const value = data[field];
    let result: ValidationResult;

    switch (type) {
      case 'date':
        result = validateDate(value);
        break;
      case 'phone':
        result = validatePhone(value);
        break;
      case 'area':
        result = validateArea(value);
        break;
      case 'location':
        result = validateLocation(value);
        break;
      case 'nationalId':
        result = validateNationalId(value);
        break;
      case 'amount':
        result = validateAmount(value);
        break;
      default:
        continue;
    }

    if (result.errors.length > 0) {
      fieldErrors[field] = result.errors;
    }
    if (result.warnings.length > 0) {
      fieldWarnings[field] = result.warnings;
    }
    if (result.corrected && result.value !== undefined) {
      corrected[field] = result.value;
    }
  }

  const isValid = Object.keys(fieldErrors).length === 0;

  return { isValid, fieldErrors, fieldWarnings, corrected };
};

// ============================================
// FIRMWARE DATA ERROR RECOVERY (PCB)
// ============================================
/**
 * Handle corrupted or out-of-spec firmware data
 * Attempts to extract sensible values using context and redundancy
 */
export const recoverFirmwareData = (firmwarePayload: any): { [key: string]: any } => {
  const recovered: { [key: string]: any } = {};
  const issues: string[] = [];

  // GPS coordinates
  if (firmwarePayload.latitude !== undefined && firmwarePayload.longitude !== undefined) {
    const gpsResult = validateGPS(firmwarePayload.latitude, firmwarePayload.longitude, false);
    if (gpsResult.isValid) {
      recovered.gpsData = gpsResult.value;
    } else {
      issues.push(`GPS coordinate error: ${gpsResult.errors[0]}`);
      // Keep original but mark as uncertain
      recovered.gpsData = {
        latitude: parseFloat(firmwarePayload.latitude),
        longitude: parseFloat(firmwarePayload.longitude),
        uncertain: true,
      };
    }
  }

  // Power consumption
  if (firmwarePayload.power !== undefined) {
    const powerResult = validatePower(firmwarePayload.power, firmwarePayload.powerRaw);
    if (powerResult.isValid) {
      recovered.power = powerResult.value;
    } else if (powerResult.value !== undefined) {
      recovered.power = powerResult.value;
      issues.push(`Power corrected: ${powerResult.warnings[0] || powerResult.errors[0]}`);
    } else {
      issues.push('Power data unavailable');
      recovered.power = null;
    }
  }

  // Timestamp
  if (firmwarePayload.timestamp) {
    const dateResult = validateDate(firmwarePayload.timestamp);
    if (dateResult.isValid) {
      recovered.timestamp = dateResult.value;
    } else {
      issues.push('Timestamp invalid; using server time');
      recovered.timestamp = new Date().toISOString().split('T')[0];
    }
  }

  // Book ID (should match request)
  recovered.bookingId = firmwarePayload.bookingId;
  recovered.farmerId = firmwarePayload.farmerId;
  recovered.toolId = firmwarePayload.toolId;

  return { recovered, issues };
};

export default {
  validateDate,
  validatePhone,
  validateGPS,
  validatePower,
  validateArea,
  validateLocation,
  validateNationalId,
  validateAmount,
  validateForm,
  recoverFirmwareData,
};

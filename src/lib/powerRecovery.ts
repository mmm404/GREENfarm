/**
 * @fileoverview Power Consumption Data Error Recovery from Firmware
 * 
 * Handles corrupted or out-of-spec power readings from STM32 microcontroller.
 * Uses calibration curves and redundant measurements to recover sensible values.
 */

import {
  POWER_STANDARDS,
  GPS_STANDARDS,
  DATE_STANDARDS,
} from '@/constants/dataStandards';

export interface PowerCalibration {
  adcMin: number;      // Minimum ADC reading (0A)
  adcMax: number;      // Maximum ADC reading (5A at 185mV/A)
  offsetMV: number;    // Sensor offset (2.5V)
  sensitivityMVPerA: number; // 185mV per amp
  systemVoltage: number; // 48V
}

export interface FirmwareDataPacket {
  bookingId: number;
  farmerId: number;
  toolId: number;
  latitude: number;
  longitude: number;
  power?: number;       // Estimated or corrupted power
  powerRaw?: number;   // Raw ADC reading (backup)
  powerRaw2?: number;  // Secondary ADC reading (redundancy)
  timestamp: string;
  gpsAccuracy?: number;
  sequenceNumber?: number; // Detect out-of-order packets
}

export interface RecoveredData {
  isValid: boolean;
  bookingId: number;
  farmerId: number;
  toolId: number;
  latitude: number;
  longitude: number;
  power: number | null;
  timestamp: string;
  issues: string[];
  corrections: string[];
  confidence: number; // 0-1, 1 = fully valid, <0.7 = questionable
}

// ============================================
// CALIBRATION DATA
// ============================================
const DEFAULT_CALIBRATION: PowerCalibration = {
  adcMin: 0,
  adcMax: 4096, // 12-bit ADC
  offsetMV: 2500, // 2.5V offset
  sensitivityMVPerA: 185, // mV per ampere
  systemVoltage: 48, // 48V system
};

// ============================================
// POWER ESTIMATION FROM RAW ADC
// ============================================

/**
 * Convert raw ADC reading to power in watts
 * Formula: P = V_system * I
 *          I = (V_out - V_offset) / (mV_per_A / 1000)
 *          V_out = ADC_value * (3.3V / 4096)
 */
export const estimatePowerFromADC = (
  adcValue: number,
  calibration: PowerCalibration = DEFAULT_CALIBRATION
): number | null => {
  try {
    // ADC reading to voltage (0-3.3V range)
    const vout = adcValue * (3.3 / calibration.adcMax);

    // Voltage to current (Amperes)
    const offsetV = calibration.offsetMV / 1000;
    const sensitivityVPerA = calibration.sensitivityMVPerA / 1000;
    const current = (vout - offsetV) / sensitivityVPerA;

    // Prevent negative currents (sensor noise)
    if (current < 0) {
      return 0;
    }

    // Current to power (Watts)
    const power = calibration.systemVoltage * current;

    // Validate result
    if (!POWER_STANDARDS.isValid(power)) {
      return null;
    }

    return POWER_STANDARDS.normalize(power);
  } catch (error) {
    return null;
  }
};

/**
 * Estimate using dual redundant readings (averaging)
 * If two ADC readings available, use median for robustness
 */
export const estimatePowerFromDualReadings = (
  adc1: number,
  adc2: number,
  calibration: PowerCalibration = DEFAULT_CALIBRATION
): number | null => {
  const power1 = estimatePowerFromADC(adc1, calibration);
  const power2 = estimatePowerFromADC(adc2, calibration);

  if (power1 === null || power2 === null) {
    return power1 || power2; // Return whichever is valid
  }

  // Average (or use median for outlier rejection)
  const average = (power1 + power2) / 2;
  const deviation = Math.abs(power1 - power2);

  // If deviation >20%, one reading may be bad (but still use average)
  if (deviation > average * 0.2) {
    return average; // Still use average, but flag as uncertain
  }

  return POWER_STANDARDS.normalize(average);
};

// ============================================
// POWER VALIDATION
// ============================================

export interface PowerValidationResult {
  isValid: boolean;
  power: number | null;
  issues: string[];
  corrections: string[];
  confidence: number;
  usedFallback: boolean;
  estimationMethod: 'provided' | 'adcEstimate' | 'dualEstimate' | 'none';
}

/**
 * Comprehensive power validation with error recovery
 */
export const validateAndRecoverPower = (
  powerData: {
    powerValue?: number;
    powerRaw?: number;
    powerRaw2?: number;
  },
  calibration: PowerCalibration = DEFAULT_CALIBRATION
): PowerValidationResult => {
  const issues: string[] = [];
  const corrections: string[] = [];
  let confidence = 1.0; // Start with full confidence
  let finalPower: number | null = null;
  let estimationMethod: PowerValidationResult['estimationMethod'] = 'none';

  // Step 1: Try provided power value
  if (powerData.powerValue !== undefined && !isNaN(powerData.powerValue)) {
    const value = parseFloat(String(powerData.powerValue));

    if (POWER_STANDARDS.isValid(value)) {
      // Value is valid as-is
      finalPower = POWER_STANDARDS.normalize(value);
      estimationMethod = 'provided';
      return {
        isValid: true,
        power: finalPower,
        issues,
        corrections,
        confidence,
        usedFallback: false,
        estimationMethod,
      };
    }

    // Value is invalid - try recovery strategies
    // Strategy 1: Is it in wrong units? (e.g., milliwatts instead of watts)
    if (value > POWER_STANDARDS.MAX_POWER && value < POWER_STANDARDS.MAX_POWER * 1000) {
      const converted = value / 1000;
      if (POWER_STANDARDS.isValid(converted)) {
        finalPower = converted;
        corrections.push(`Power was in milliwatts (${value}mW); converted to ${finalPower}W`);
        confidence = 0.85; // Slightly lower confidence for unit conversion
      }
    }

    // Strategy 2: Is it way too high? Might be oversampled
    if (value > POWER_STANDARDS.MAX_POWER * 10) {
      issues.push(`Power value ${value}W exceeds maximum; likely sensor malfunction`);
    } else {
      issues.push(`Power value ${value}W out of expected range`);
    }
  }

  // Step 2: Try estimation from raw ADC readings
  if (finalPower === null && powerData.powerRaw !== undefined) {
    if (powerData.powerRaw2 !== undefined) {
      // Dual reading available - use more robust estimation
      const estimated = estimatePowerFromDualReadings(
        powerData.powerRaw,
        powerData.powerRaw2,
        calibration
      );
      if (estimated !== null) {
        finalPower = estimated;
        corrections.push(`Estimated power from dual ADC readings: ${finalPower}W`);
        estimationMethod = 'dualEstimate';
        confidence = 0.9; // High confidence with redundancy
      }
    } else {
      // Single raw reading
      const estimated = estimatePowerFromADC(powerData.powerRaw, calibration);
      if (estimated !== null) {
        finalPower = estimated;
        corrections.push(`Estimated power from ADC reading: ${finalPower}W`);
        estimationMethod = 'adcEstimate';
        confidence = 0.75; // Medium confidence with single ADC
      }
    }
  }

  // Step 3: Final assessment
  if (finalPower === null) {
    issues.push('Could not recover valid power data from any source');
    confidence = 0;
  }

  return {
    isValid: finalPower !== null,
    power: finalPower,
    issues,
    corrections,
    confidence,
    usedFallback: estimationMethod !== 'none',
    estimationMethod,
  };
};

// ============================================
// COMPLETE FIRMWARE DATA RECOVERY
// ============================================

/**
 * Recover entire firmware packet, using all available error correction
 */
export const recoverFirmwarePacket = (
  packet: FirmwareDataPacket,
  calibration: PowerCalibration = DEFAULT_CALIBRATION
): RecoveredData => {
  const issues: string[] = [];
  const corrections: string[] = [];
  let confidence = 1.0;

  // Recover GPS
  let gpsIsValid = true;
  const gpsValidation = validateGPSCoordinates(packet.latitude, packet.longitude, packet.gpsAccuracy);
  if (!gpsValidation.isValid) {
    issues.push(...gpsValidation.issues);
    gpsIsValid = false;
    confidence *= 0.8; // Lower confidence if GPS invalid
  }

  // Recover Power
  const powerValidation = validateAndRecoverPower(
    {
      powerValue: packet.power,
      powerRaw: packet.powerRaw,
      powerRaw2: packet.powerRaw2,
    },
    calibration
  );
  issues.push(...powerValidation.issues);
  corrections.push(...powerValidation.corrections);
  confidence *= powerValidation.confidence;

  // Recover Timestamp
  let timestamp = packet.timestamp;
  const dateValidation = validateTimestamp(packet.timestamp);
  if (!dateValidation.isValid) {
    timestamp = new Date().toISOString().split('T')[0]; // Use server time
    corrections.push('Timestamp invalid; using server time');
    confidence *= 0.7;
  }

  return {
    isValid: gpsIsValid && powerValidation.isValid && dateValidation.isValid,
    bookingId: packet.bookingId,
    farmerId: packet.farmerId,
    toolId: packet.toolId,
    latitude: packet.latitude,
    longitude: packet.longitude,
    power: powerValidation.power,
    timestamp,
    issues,
    corrections,
    confidence,
  };
};

// ============================================
// HELPER VALIDATORS
// ============================================

interface GPSValidationResult {
  isValid: boolean;
  issues: string[];
}

const validateGPSCoordinates = (
  latitude: number,
  longitude: number,
  accuracy?: number
): GPSValidationResult => {
  const issues: string[] = [];

  if (!GPS_STANDARDS.isValidLatitude(latitude)) {
    issues.push(`Invalid latitude: ${latitude}`);
  }

  if (!GPS_STANDARDS.isValidLongitude(longitude)) {
    issues.push(`Invalid longitude: ${longitude}`);
  }

  if (accuracy && accuracy > 50) {
    issues.push(`GPS accuracy ${accuracy}m exceeds 50m threshold`);
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
};

interface DateValidationResult {
  isValid: boolean;
  issues: string[];
}

const validateTimestamp = (timestamp: string): DateValidationResult => {
  const issues: string[] = [];

  if (!DATE_STANDARDS.REGEX.test(timestamp)) {
    issues.push(`Invalid timestamp format: ${timestamp}`);
  }

  const ts = new Date(timestamp);
  if (isNaN(ts.getTime())) {
    issues.push('Timestamp is not a valid date');
  }

  const now = new Date();
  if (ts > now) {
    issues.push('Timestamp is in the future');
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
};

// ============================================
// EXPORT
// ============================================

export default {
  estimatePowerFromADC,
  estimatePowerFromDualReadings,
  validateAndRecoverPower,
  recoverFirmwarePacket,
};

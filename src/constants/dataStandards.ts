/**
 * KILIKAWI Global Data Standards
 * 
 * This file defines all data format standards used across the system.
 * All forms, APIs, and firmware integration MUST conform to these standards.
 * Non-conforming data triggers validation errors or automatic correction.
 */

// ============================================
// DATE STANDARDS
// ============================================
export const DATE_STANDARDS = {
  // ISO 8601 format: YYYY-MM-DD
  FORMAT: 'YYYY-MM-DD',
  REGEX: /^\d{4}-\d{2}-\d{2}$/,
  TIMEZONE: 'Africa/Nairobi', // EAT (East Africa Time)
  EXAMPLE: '2026-02-27',
  
  // Validation
  isValid: (date: string): boolean => {
    if (!DATE_STANDARDS.REGEX.test(date)) return false;
    const d = new Date(date);
    return d instanceof Date && !isNaN(d.getTime());
  },
};

// ============================================
// PHONE NUMBER STANDARDS
// ============================================
export const PHONE_STANDARDS = {
  // Kenya: +254 followed by 9 digits
  // Formats supported:
  // 1. +254712345678 (with +)
  // 2. 0712345678 (local)
  // 3. 254712345678 (country code no +)
  COUNTRY_CODE: '254',
  MIN_LENGTH: 9,
  MAX_LENGTH: 13,
  
  // Regex: accepts above formats
  REGEX: /^(\+?254|0)([1-9]\d{8})$/,
  
  // Standardized format: +254XXXXXXXXX
  STANDARD_FORMAT: '+254XXXXXXXXX',
  EXAMPLE: '+254712345678',
  
  // Validation and formatting
  isValid: (phone: string): boolean => {
    return PHONE_STANDARDS.REGEX.test(phone.trim());
  },
  
  normalize: (phone: string): string => {
    const cleaned = phone.trim().replace(/[\s\-()]/g, '');
    
    if (cleaned.startsWith('+254')) {
      return cleaned;
    }
    if (cleaned.startsWith('254')) {
      return '+' + cleaned;
    }
    if (cleaned.startsWith('0')) {
      return '+254' + cleaned.slice(1);
    }
    
    // If no valid prefix, assume Kenya
    return '+254' + cleaned;
  },
};

// ============================================
// GPS DATA STANDARDS  
// ============================================
export const GPS_STANDARDS = {
  // Decimal degrees with 6 decimal places (±0.1 meter accuracy)
  // Format: -1.234567, 36.123456
  LAT_MIN: -90,
  LAT_MAX: 90,
  LNG_MIN: -180,
  LNG_MAX: 180,
  
  // Kenya bounds (approximate)
  KENYA_LAT_MIN: -4.68,
  KENYA_LAT_MAX: 4.62,
  KENYA_LNG_MIN: 23.02,
  KENYA_LNG_MAX: 41.90,
  
  // Precision: 6 decimal places for ±0.1m accuracy
  DECIMAL_PLACES: 6,
  
  EXAMPLE: { latitude: -1.286389, longitude: 36.817223 },
  
  // Validation
  isValidLatitude: (lat: number): boolean => {
    return !isNaN(lat) && lat >= GPS_STANDARDS.LAT_MIN && lat <= GPS_STANDARDS.LAT_MAX;
  },
  
  isValidLongitude: (lng: number): boolean => {
    return !isNaN(lng) && lng >= GPS_STANDARDS.LNG_MIN && lng <= GPS_STANDARDS.LNG_MAX;
  },
  
  isValidPoint: (lat: number, lng: number): boolean => {
    return GPS_STANDARDS.isValidLatitude(lat) && GPS_STANDARDS.isValidLongitude(lng);
  },
  
  isInKenya: (lat: number, lng: number): boolean => {
    return (
      lat >= GPS_STANDARDS.KENYA_LAT_MIN &&
      lat <= GPS_STANDARDS.KENYA_LAT_MAX &&
      lng >= GPS_STANDARDS.KENYA_LNG_MIN &&
      lng <= GPS_STANDARDS.KENYA_LNG_MAX
    );
  },
  
  // Format to standard decimal places
  normalize: (lat: number, lng: number): { latitude: number; longitude: number } => {
    return {
      latitude: parseFloat(lat.toFixed(GPS_STANDARDS.DECIMAL_PLACES)),
      longitude: parseFloat(lng.toFixed(GPS_STANDARDS.DECIMAL_PLACES)),
    };
  },
};

// ============================================
// POWER CONSUMPTION STANDARDS
// ============================================
export const POWER_STANDARDS = {
  // Unit: kilowatt-hours (kWh)
  UNIT: 'kWh',
  
  // Measured/stored as watts (W), converted to kWh for display
  SENSOR_UNIT: 'mW', // Milliwatts from firmware
  
  // Valid range for agricultural equipment (48V system)
  MIN_POWER: 0, // watts
  MAX_POWER: 50000, // 50 kW (reasonable max for tiller)
  
  // Current sensor specs: ACS712-5A, 185mV/A
  ADC_BITS: 12, // 12-bit ADC
  ADC_RESOLUTION: 3.3 / 4096, // 3.3V / 2^12
  CURRENT_SENSOR_MV_PER_A: 185,
  CURRENT_SENSOR_OFFSET_V: 2.5,
  SYSTEM_VOLTAGE: 48, // volts
  
  // Accuracy
  DECIMAL_PLACES: 2,
  
  UNIT_DISPLAY: 'kWh',
  RATE_PER_KWH: 50, // KES per kWh
  
  EXAMPLE: 125.50, // kWh
  
  // Validation
  isValid: (power: number): boolean => {
    return !isNaN(power) && power >= POWER_STANDARDS.MIN_POWER && power <= POWER_STANDARDS.MAX_POWER;
  },
  
  // Normalize to 2 decimal places
  normalize: (power: number): number => {
    const normalized = parseFloat(power.toFixed(POWER_STANDARDS.DECIMAL_PLACES));
    return Math.max(POWER_STANDARDS.MIN_POWER, Math.min(POWER_STANDARDS.MAX_POWER, normalized));
  },
};

// ============================================
// AREA STANDARDS
// ============================================
export const AREA_STANDARDS = {
  // Unit: acres
  UNIT: 'acres',
  
  // Valid range
  MIN_AREA: 0.1, // 0.1 acres minimum
  MAX_AREA: 10000, // 10,000 acres maximum
  
  // Decimal places
  DECIMAL_PLACES: 2,
  
  // Conversion factors
  ACRES_TO_SQM: 4046.86,
  ACRES_TO_HECTARES: 0.404686,
  
  EXAMPLE: 2.5, // acres
  
  // Validation
  isValid: (area: number): boolean => {
    return !isNaN(area) && area >= AREA_STANDARDS.MIN_AREA && area <= AREA_STANDARDS.MAX_AREA;
  },
  
  normalize: (area: number): number => {
    const normalized = parseFloat(area.toFixed(AREA_STANDARDS.DECIMAL_PLACES));
    return Math.max(AREA_STANDARDS.MIN_AREA, Math.min(AREA_STANDARDS.MAX_AREA, normalized));
  },
};

// ============================================
// LOCATION & ADDRESS STANDARDS
// ============================================
export const LOCATION_STANDARDS = {
  // Kenya administrative divisions
  // Note: Use Google Places API or OpenStreetMap Nominatim for validation
  
  // Format: "County, Sub-County" or use GPS coordinates
  FORMAT: 'County, Sub-County',
  
  // Validation: must be non-empty and in Kenya (verify via API)
  MIN_LENGTH: 3,
  MAX_LENGTH: 100,
  
  // Standard Kenya counties
  VALID_COUNTIES: [
    'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet',
    'Embu', 'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado',
    'Kakamega', 'Kamba', 'Kericho', 'Kiambu', 'Kilifi',
    'Kimbu', 'Kisii', 'Kisumu', 'Kitui', 'Kwale',
    'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera',
    'Marsabit', 'Meru', 'Migori', 'Mombasa', 'Murang\'a',
    'Nairobi', 'Nakuru', 'Nandi', 'Narok', 'Nyamira',
    'Nyeri', 'Samburu', 'Siaya', 'Taita Taveta', 'Tana River',
    'Tharaka-Nithi', 'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga',
    'Wajir', 'West Pokot',
  ],
  
  EXAMPLE: 'Kiambu, Limuru',
  
  isValidCounty: (county: string): boolean => {
    return LOCATION_STANDARDS.VALID_COUNTIES.includes(county.trim());
  },
};

// ============================================
// NATIONAL ID STANDARDS
// ============================================
export const NATIONAL_ID_STANDARDS = {
  // Kenya: typically numeric, 6-8 digits
  // Format: XXXXXXXX
  REGEX: /^\d{6,8}$/,
  MIN_LENGTH: 6,
  MAX_LENGTH: 8,
  EXAMPLE: '12345678',
  
  isValid: (id: string): boolean => {
    return NATIONAL_ID_STANDARDS.REGEX.test(id.trim());
  },
};

// ============================================
// CURRENCY & FINANCIAL STANDARDS
// ============================================
export const FINANCIAL_STANDARDS = {
  CURRENCY: 'KES', // Kenyan Shilling
  CURRENCY_SYMBOL: 'KES',
  
  // Decimal places: 2 (cents)
  DECIMAL_PLACES: 2,
  
  // Min/max transaction amounts
  MIN_TRANSACTION: 0.01,
  MAX_TRANSACTION: 999999.99,
  
  // Payment rates
  RATE_PER_KWH: 50, // KES per kWh
  RATE_PER_ACRE: 500, // KES per acre
  
  // Down payment requirement (percentage)
  DOWN_PAYMENT_PERCENT: 10,
  
  normalize: (amount: number): number => {
    return parseFloat(amount.toFixed(FINANCIAL_STANDARDS.DECIMAL_PLACES));
  },
};

// ============================================
// BOOKING/TOOL STATUS STANDARDS
// ============================================
export const STATUS_STANDARDS = {
  // Tool status
  TOOL_STATUS: {
    AVAILABLE: 'available',
    IN_USE: 'in-use',
    MAINTENANCE: 'maintenance',
  } as const,
  
  // Booking status
  BOOKING_STATUS: {
    PENDING: 'pending',
    ACTIVE: 'active',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
  } as const,
  
  // Payment status
  PAYMENT_STATUS: {
    NOT_PAID: 'not-paid',
    PARTIAL: 'partial',
    PAID: 'paid',
  } as const,
};

// ============================================
// API ENDPOINTS FOR EXTERNAL DATA
// ============================================
export const API_ENDPOINTS = {
  // Google Places API for location/area lookup
  GOOGLE_PLACES_API: 'https://maps.googleapis.com/maps/api/place',
  
  // OpenStreetMap Nominatim for reverse geocoding
  NOMINATIM_API: 'https://nominatim.openstreetmap.org',
  
  // Kenya administrative boundaries (from KNBS or similar)
  KENYA_BOUNDARIES_API: 'https://api.example.com/kenya/boundaries',
  
  // Weather API for area context (optional)
  WEATHER_API: 'https://api.openweathermap.org/data/2.5',
};

// ============================================
// VALIDATION ERROR MESSAGES
// ============================================
export const VALIDATION_MESSAGES = {
  // Date errors
  INVALID_DATE: 'Date must be in YYYY-MM-DD format (e.g., 2026-02-27)',
  DATE_IN_FUTURE: 'Date cannot be in the future',
  DATE_TOO_OLD: 'Date is too far in the past',
  
  // Phone errors
  INVALID_PHONE: 'Phone must be valid Kenyan number (+254XXXXXXXXX or 07XXXXXXXX)',
  PHONE_TOO_SHORT: 'Phone number too short',
  PHONE_TOO_LONG: 'Phone number too long',
  
  // GPS errors
  INVALID_LATITUDE: `Latitude must be between ${GPS_STANDARDS.LAT_MIN} and ${GPS_STANDARDS.LAT_MAX}`,
  INVALID_LONGITUDE: `Longitude must be between ${GPS_STANDARDS.LNG_MIN} and ${GPS_STANDARDS.LNG_MAX}`,
  GPS_NOT_IN_KENYA: 'GPS coordinates must be within Kenya boundaries',
  GPS_TOO_INACCURATE: 'GPS accuracy must be better than 50 meters',
  
  // Power errors
  INVALID_POWER: `Power consumption must be between ${POWER_STANDARDS.MIN_POWER} and ${POWER_STANDARDS.MAX_POWER} watts`,
  POWER_TOO_LOW: 'Power consumption seems too low',
  POWER_TOO_HIGH: 'Power consumption seems too high - check sensor calibration',
  
  // Area errors
  INVALID_AREA: `Area must be between ${AREA_STANDARDS.MIN_AREA} and ${AREA_STANDARDS.MAX_AREA} acres`,
  AREA_TOO_SMALL: 'Area is too small for practical use',
  AREA_TOO_LARGE: 'Area exceeds maximum allowed',
  
  // Location errors
  INVALID_LOCATION: 'Location must be a valid Kenya county and sub-county',
  INVALID_COUNTY: 'County not found in Kenya administrative divisions',
  LOCATION_REQUIRED: 'Location cannot be empty',
  
  // National ID errors
  INVALID_NATIONAL_ID: 'National ID must be 6-8 digits',
  
  // Financial errors
  INVALID_AMOUNT: 'Amount must be positive and less than maximum allowed',
};

// ============================================
// EXPORT ALL STANDARDS
// ============================================
export const ALL_STANDARDS = {
  DATE: DATE_STANDARDS,
  PHONE: PHONE_STANDARDS,
  GPS: GPS_STANDARDS,
  POWER: POWER_STANDARDS,
  AREA: AREA_STANDARDS,
  LOCATION: LOCATION_STANDARDS,
  NATIONAL_ID: NATIONAL_ID_STANDARDS,
  FINANCIAL: FINANCIAL_STANDARDS,
  STATUS: STATUS_STANDARDS,
  API: API_ENDPOINTS,
  MESSAGES: VALIDATION_MESSAGES,
};

export default ALL_STANDARDS;

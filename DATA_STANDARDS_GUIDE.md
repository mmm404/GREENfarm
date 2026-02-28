# Global Data Standards - KILIKAWI System

## Overview

All data in the KILIKAWI Green Farm Dashboard must conform to strict global standards. This ensures data integrity, prevents errors, and enables seamless integration between firmware, web, and backend systems.

**Key Principle:** If data doesn't conform to standards, forms **CANNOT be submitted**, and firmware data is **automatically corrected or rejected** with clear error messages.

---

## 1. Date Standards

### Standard Format
- **Format:** ISO 8601 (`YYYY-MM-DD`)
- **Timezone:** Africa/Nairobi (EAT, UTC+3)
- **Example:** `2026-02-27`

### Validation Rules
- Must be valid calendar date
- Cannot be in the future
- Should not be more than 10 years old (warning only)

### Implementation

```typescript
import { validateDate, DATE_STANDARDS } from '@/lib/validation';

// Validate input
const result = validateDate('2026-02-27');
if (result.isValid) {
  // Use result.value
}

// Check format
if (!DATE_STANDARDS.REGEX.test(dateString)) {
  // Invalid format
}
```

### Frontend Form

```tsx
<Input
  type="date"
  onChange={(e) => {
    const result = validateDate(e.target.value);
    if (!result.isValid) {
      setError(result.errors[0]);
    }
  }}
/>
```

---

## 2. Phone Number Standards

### Standard Format
- **Country:** Kenya (+254)
- **Format:** `+254XXXXXXXXX` (standard), `07XXXXXXXX` (local), `254XXXXXXXXX` (country code)
- **Length:** 12-13 characters with country code
- **Example:** `+254712345678` or `0712345678`

### Validation Rules
- Must be valid Kenyan number
- Automatically normalized to +254 format
- Non-matching formats are rejected

### Implementation

```typescript
import { validatePhone, PHONE_STANDARDS } from '@/lib/validation';

// Validate and normalize
const result = validatePhone('0712345678');
if (result.isValid) {
  const normalizedPhone = result.value; // '+254712345678'
  const wasCorrected = result.corrected; // true if normalized
}

// Manual normalization
const normalized = PHONE_STANDARDS.normalize(userInput);
```

### Frontend Form with Validation

```tsx
const [phone, setPhone] = useState('');
const [phoneError, setPhoneError] = useState<string>('');

const handlePhoneChange = (value: string) => {
  setPhone(value);
  const result = validatePhone(value);
  if (result.errors.length > 0) {
    setPhoneError(result.errors[0]);
  } else {
    setPhoneError('');
  }
};

return (
  <div>
    <Input
      value={phone}
      onChange={(e) => handlePhoneChange(e.target.value)}
      placeholder="+254... or 07..."
      className={phoneError ? 'border-destructive' : ''}
    />
    {phoneError && <span className="text-destructive text-sm">{phoneError}</span>}
  </div>
);
```

---

## 3. GPS Data Standards

### Standard Format

**Decimal Degrees with 6 decimal places**

```
Latitude:  -4.0° to 4.6° (Kenya bounds)
Longitude: 23.0° to 41.9° (Kenya bounds)
Precision: ±0.1 meter (6 decimal places)
```

**Example:**
```json
{
  "latitude": -0.954389,
  "longitude": 36.648347
}
```

### Validation Rules

✅ **Valid:**
- Within global bounds: ±180°/±90°
- Within Kenya bounds (strict mode)
- 6 decimal places maximum
- Non-NaN numbers

❌ **Invalid:**
- Outside bounds
- NaN or null values
- Corrupted firmware data

### Implementation

```typescript
import { validateGPS, GPS_STANDARDS } from '@/lib/validation';

// Validate GPS coordinates
const result = validateGPS({latitude}, {longitude});
if (result.isValid) {
  const normalized = result.value; // Normalized to 6 decimals
}

// Check if in Kenya
if (GPS_STANDARDS.isInKenya(lat, lng)) {
  // Process Kenya-specific logic
}

// Normalize to standard precision
const { latitude, longitude } = GPS_STANDARDS.normalize(lat, lng);
```

### Firmware GPS Handling

```c
// From gps_power.c
float latitude = -0.954389;  // Decimal degrees
float longitude = 36.648347;

// Convert from SIM808 DDmm.mmmm format
void parse_gps_coordinate(char* gps_string, float* decimal_degrees) {
  // Firmware implementation handles conversion to decimal degrees
  // See GPS_STANDARDS.normalize() for validation
}
```

---

## 4. Power Consumption Standards

### Standard Unit
- **Unit:** Kilowatt-hours (kWh) for display
- **Internal Storage:** Watts (W)
- **Sensor Unit:** Milliwatts (mW) from firmware
- **Valid Range:** 0 - 50,000 watts
- **Precision:** 2 decimal places
- **Example:** `125.50` kWh

### Sensor Specifications

**ACS712-5A Current Sensor:**
- Sensitivity: 185 mV/A
- Offset: 2.5V
- System Voltage: 48V DC
- ADC: 12-bit resolution

### Validation Rules

✅ **Valid:**
- 0 ≤ power ≤ 50,000 W
- Numeric value
- Properly calibrated sensor

❌ **Invalid:**
- Negative values
- Exceeds max (50 kW)
- Non-numeric
- Sensor calibration issues

### Error Recovery (Firmware)

If firmware sends corrupted power data, system attempts:
1. **Unit Conversion:** Is it in mW instead of W? Convert automatically
2. **ADC Estimation:** Has raw ADC value? Estimate power from raw reading
3. **Rejection:** If all recovery attempts fail, reject with error

### Implementation

```typescript
import { validatePower, recoverFirmwareData } from '@/lib/validation';

// Validate user input
const result = validatePower(userInput);

// Recover from firmware corruption
const firmwarePayload = {
  power: 500000, // Possibly corrupted
  powerRaw: 2048 // Raw ADC reading (backup)
};
const recovered = recoverFirmwareData(firmwarePayload);
// Returns: { power: 250 (estimated from ADC) }

// Convert to display units (mW to W)
const displayPower = power / 1000; // Convert milliwatts to watts
```

### Frontend Form

```tsx
const [power, setPower] = useState('');
const [powerError, setPowerError] = useState('');

const handlePowerChange = (value: string) => {
  setPower(value);
  const result = validatePower(value);
  if (!result.isValid) {
    setPowerError(result.errors[0]);
  } else {
    setPowerError('');
    if (result.warnings.length > 0) {
      toast({ description: result.warnings[0] });
    }
  }
};
```

---

## 5. Area Standards

### Standard Unit
- **Unit:** Acres
- **Valid Range:** 0.1 - 10,000 acres
- **Precision:** 2 decimal places
- **Example:** `2.50` acres

### Conversion Factors
```
1 acre = 4,046.86 m²
1 acre = 0.40 hectares
```

### Validation Rules
✅ **Valid:** 0.1 ≤ area ≤ 10,000
❌ **Invalid:** Negative, zero, exceeds max

### Automatic Estimation

Area can be automatically estimated from GPS trails (Shoelace algorithm):

```typescript
import { estimateAreaFromGPSTrail } from '@/services/locationService';

const gpsPoints = [
  { latitude: -0.95, longitude: 36.64 },
  { latitude: -0.96, longitude: 36.65 },
  // ... more points
];

const estimatedArea = estimateAreaFromGPSTrail(gpsPoints);
// Returns area in acres (calculated from GPS polygon)
```

### Implementation

```typescript
import { validateArea, AREA_STANDARDS } from '@/lib/validation';

// Validate user input
const result = validateArea(userInput);

// Normalize to standard precision
const normalizedArea = AREA_STANDARDS.normalize(123.456); // Returns 123.46
```

---

## 6. Location Standards

### Standard Format
- **Format:** `"County, Sub-County"` or GPS coordinates
- **Example:** `"Kiambu, Limuru"`
- **Length:** 3-100 characters
- **Source:** Kenya administrative boundaries

### Valid Counties
All 47 Kenyan counties are pre-validated:

```
Baringo, Bomet, Bungoma, Busia, Elgeyo-Marakwet,
Embu, Garissa, Homa Bay, Isiolo, Kajiado, Kakamega,
... (full list in dataStandards.ts)
```

### Location Autocomplete

Use location service for type-ahead suggestions:

```typescript
import { searchLocations, searchCounties, getLocationFromCoordinates } from '@/services/locationService';

// Search by query
const suggestions = await searchLocations('Kiambu');
// Returns: [{ name: 'Kiambu', county: 'Kiambu', ... }]

// Get county suggestions (offline)
const counties = searchCounties('Kia');
// Returns: ['Kiambu']

// Reverse geocode (GPS to location)
const location = await getLocationFromCoordinates(-0.954, 36.648);
// Returns: { county: 'Kiambu', subcounty: 'Limuru', ... }
```

### Frontend Form with Suggestions

```tsx
const [location, setLocation] = useState('');
const [suggestions, setSuggestions] = useState<string[]>([]);
const [locationError, setLocationError] = useState('');

const handleLocationChange = (value: string) => {
  setLocation(value);
  
  // Show suggestions
  if (value.length >= 2) {
    const county = searchCounties(value);
    setSuggestions(county.slice(0, 5));
  }
  
  // Validate
  const result = validateLocation(value);
  if (result.errors.length > 0) {
    setLocationError(result.errors[0]);
  } else {
    setLocationError('');
  }
};

return (
  <div className="relative">
    <Input
      value={location}
      onChange={(e) => handleLocationChange(e.target.value)}
      placeholder="County, Sub-county"
      className={locationError ? 'border-destructive' : ''}
    />
    {locationError && <span className="text-destructive text-sm">{locationError}</span>}
    
    {/* Autocomplete dropdown */}
    {suggestions.length > 0 && (
      <div className="absolute top-full left-0 right-0 bg-white border rounded shadow">
        {suggestions.map((county) => (
          <button
            key={county}
            onClick={() => {
              setLocation(county);
              setSuggestions([]);
            }}
            className="w-full text-left px-3 py-2 hover:bg-gray-100"
          >
            {county}
          </button>
        ))}
      </div>
    )}
  </div>
);
```

---

## 7. National ID Standards

### Standard Format
- **Format:** 6-8 digits numeric
- **Example:** `12345678`
- **Regex:** `/^\d{6,8}$/`

### Validation Rules
✅ **Valid:** 6-8 digits, numeric only
❌ **Invalid:** Text, spaces, symbols, wrong length

### Implementation

```typescript
import { validateNationalId, NATIONAL_ID_STANDARDS } from '@/lib/validation';

const result = validateNationalId(input);
if (result.isValid) {
  saveId(result.value);
}
```

---

## 8. Financial Standards

### Currency
- **Currency:** Kenyan Shilling (KES)
- **Precision:** 2 decimal places (cents)
- **Valid Range:** 0.01 - 999,999.99 KES

### Rates (Configurable)
```
RATE_PER_KWH = 50 KES/kWh
RATE_PER_ACRE = 500 KES/acre
DOWN_PAYMENT = 10% of total
```

### Implementation

```typescript
import { validateAmount, FINANCIAL_STANDARDS } from '@/lib/validation';

const result = validateAmount(userInput);
const normalizedAmount = FINANCIAL_STANDARDS.normalize(result.value);

// Calculate cost
const cost = (power * FINANCIAL_STANDARDS.RATE_PER_KWH)
          + (area * FINANCIAL_STANDARDS.RATE_PER_ACRE);
```

---

## 9. Form Validation (Batch)

### How to Validate Entire Forms

```typescript
import { validateForm } from '@/lib/validation';

// Define form schema
const schema = {
  dateField: 'date',
  phoneField: 'phone',
  areaField: 'area',
  locationField: 'location',
  nationalIdField: 'nationalId',
  amountField: 'amount',
};

// Get form data
const formData = {
  dateField: '2026-02-27',
  phoneField: '0712345678',
  areaField: '2.5',
  locationField: 'Kiambu',
  nationalIdField: '12345678',
  amountField: '500',
};

// Validate
const result = validateForm(formData, schema);

if (!result.isValid) {
  // Display field-specific errors
  Object.entries(result.fieldErrors).forEach(([field, errors]) => {
    console.error(`${field}: ${errors[0]}`);
  });
  return; // Cannot submit
}

// Show any warnings
Object.entries(result.fieldWarnings).forEach(([field, warnings]) => {
  console.warn(`${field}: ${warnings[0]}`);
});

// Get corrected values
const cleanData = { ...formData, ...result.corrected };
```

### React Hook Example

```tsx
const [formData, setFormData] = useState({});
const [errors, setErrors] = useState<Record<string, string[]>>({});
const [canSubmit, setCanSubmit] = useState(false);

const handleSubmit = () => {
  const schema = { /* ... */ };
  const validation = validateForm(formData, schema);
  
  if (!validation.isValid) {
    setErrors(validation.fieldErrors);
    toast({ variant: 'destructive', description: 'Please fix errors' });
    setCanSubmit(false);
    return;
  }
  
  // Form is valid, can submit
  setCanSubmit(true);
  submitForm(formData);
};

return (
  <form>
    {/* Fields... */}
    <button
      onClick={handleSubmit}
      disabled={!canSubmit || Object.keys(errors).length > 0}
    >
      Submit
    </button>
  </form>
);
```

---

## 10. Firmware Data Error Recovery

### Automatic Error Correction

When firmware (PCB/STM32) sends non-conforming data:

```typescript
import { recoverFirmwareData } from '@/lib/validation';

const firmwarePayload = {
  bookingId: 1,
  latitude: -0.954389,
  longitude: 36.648347,
  power: 500000, // Possibly corrupted (too high)
  powerRaw: 2048, // Raw ADC value (backup data)
  timestamp: '2026-02-27'
};

const { recovered, issues } = recoverFirmwareData(firmwarePayload);

// recovered = {
//   gpsData: { latitude: -0.954389, longitude: 36.648347 },
//   power: 250 (estimated from ADC),
//   timestamp: '2026-02-27',
//   ...
// }

// issues = [
//   "Power corrected: Power was in milliwatts; converted to watts"
// ]
```

### Recovery Strategies

| Problem | Strategy | Result |
|---------|----------|--------|
| GPS out of bounds | Mark as `uncertain` | Stored but flagged |
| Power too high | Check for unit mismatch | Convert mW→W if valid |
| Power invalid | Use raw ADC | Estimate from calibration |
| Timestamp invalid | Use server time | Accept with warning |
| Missing booking ID | Reject | Error logged |

### Firmware Integration

Update `gps_power.c` to include raw ADC backup:

```c
typedef struct {
  float latitude;
  float longitude;
  int power_raw;        // Raw ADC reading (backup)
  float power_estimated; // Calculated power
  char timestamp[20];
  int booking_id;
} gps_power_data_t;
```

---

## 11. API Integration

### Location APIs (Optional Enhancements)

Use external APIs for enhanced location validation:

```typescript
// Google Places API (requires API key)
const suggestions = await searchLocations('Nairobi');

// OpenStreetMap Nominatim (free, no API key)
const location = await getLocationFromCoordinates(-0.954, 36.648);
```

### Backend Validation

Backend MUST also validate all incoming data using same standards:

```typescript
// Express.js example
app.post('/api/farmers', (req, res) => {
  const { phone, nationalId, location } = req.body;
  
  // Validate using same standards
  const phoneValidation = validatePhone(phone);
  if (!phoneValidation.isValid) {
    return res.status(400).json({ errors: phoneValidation.errors });
  }
  
  // REST OF VALIDATION...
  
  // Use normalized values
  const farmer = {
    phone: phoneValidation.value, // Normalized phone
    // ...
  };
  
  saveFarmer(farmer);
});
```

---

## 12. Common Mistakes & How to Avoid

### ❌ DON'T:

1. **Accept arbitrary date formats**
   ```typescript
   // Wrong
   const date = userInput; // "27/02/2026" not valid
   ```

2. **Skip phone normalization**
   ```typescript
   // Wrong
   farmer.phone = userInput; // "+254712...", "0712...", "254712..." mixed
   ```

3. **Use raw GPS from firmware**
   ```typescript
   // Wrong
   const lat = sensorData.latitude; // May be in DDmm.mmmm format
   ```

4. **Display area without rounding**
   ```typescript
   // Wrong
   console.log(area); // 2.5123456789 acres
   ```

5. **Accept location without validation**
   ```typescript
   // Wrong
   farmer.location = userInput; // "xyz" or non-existent county
   ```

### ✅ DO:

1. **Use validation utilities**
   ```typescript
   const result = validateDate(userInput);
   if (result.isValid) useValue(result.value);
   ```

2. **Normalize all inputs**
   ```typescript
   const normalized = {
     phone: PHONE_STANDARDS.normalize(input),
     area: AREA_STANDARDS.normalize(input),
   };
   ```

3. **Handle firmware errors gracefully**
   ```typescript
   const { recovered, issues } = recoverFirmwareData(payload);
   logIssues(issues); // Log for debugging
   saveValidData(recovered); // Save corrected data
   ```

4. **Show clear error messages**
   ```typescript
   if (!result.isValid) {
     showError(result.errors[0]); // First error message
     showWarnings(result.warnings); // Informational only
   }
   ```

5. **Prevent form submission on validation failure**
   ```tsx
   <button disabled={Object.keys(errors).length > 0}>
     Submit
   </button>
   ```

---

## 13. Testing

### Unit Tests for Validators

```typescript
import { test, expect } from 'vitest';
import { validatePhone, validateGPS, validateArea } from '@/lib/validation';

test('Phone validation', () => {
  expect(validatePhone('+254712345678').isValid).toBe(true);
  expect(validatePhone('0712345678').isValid).toBe(true);
  expect(validatePhone('712345678').isValid).toBe(false);
});

test('GPS validation', () => {
  expect(validateGPS(-0.954, 36.648).isValid).toBe(true);
  expect(validateGPS(-91, 36.648).isValid).toBe(false);
});

test('Area validation', () => {
  expect(validateArea(2.5).isValid).toBe(true);
  expect(validateArea(0.05).isValid).toBe(false); // Too small
});
```

---

## 14. Files & References

| File | Purpose |
|------|---------|
| `src/constants/dataStandards.ts` | All standard definitions |
| `src/lib/validation.ts` | All validation functions |
| `src/services/locationService.ts` | Location & area APIs |
| `src/pages/Farmers.tsx` | Example form with validation |
| `GPS-Tracker/Firmware/Core/Src/gps_power.c` | Firmware data generation |

---

## Summary

- **All data MUST conform to standards**
- **Forms cannot be submitted if validation fails**
- **Firmware data is automatically corrected when possible**
- **Error messages are clear and actionable**
- **User input is normalized to standard formats**
- **APIs provide enhanced location validation (optional)**

This ensures a reliable, consistent, and maintainable system across all platforms.

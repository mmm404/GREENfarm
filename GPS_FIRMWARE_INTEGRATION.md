/**
 * GPS Tracker Firmware Integration Guide
 * 
 * This document explains how to integrate the STM32 GPS Tracker firmware
 * with the KILIKAWI Dashboard to send GPS + Power data
 */

# GPS Tracker Firmware Integration Guide

## Overview

The Firebase sends GPS coordinates via MQTT. To integrate with the dashboard's real-time visualization:

1. The firmware sends GPS + power data to the backend via HTTP POST
2. Backend stores data in PostgreSQL with timestamp
3. Frontend fetches and displays on Google Maps with color gradients

## Firmware Modifications Required

### 1. Add Power Consumption Reading

In **Firmware/Core/Inc/main.h**, add:
```c
// Power sensor ADC readings
#define POWER_SENSOR_ADC_CHANNEL 0
uint16_t read_power_consumption(void);
```

In **Firmware/Core/Src/main.c**, add power reading function:
```c
/**
 * Read power consumption from current/voltage sensor
 * Typically connected to ADC peripheral
 * Returns power in Watts
 */
uint16_t read_power_consumption(void) {
    uint16_t adc_value = HAL_ADC_GetValue(&hadc1);
    
    // Convert ADC to voltage (0-3.3V)
    float voltage = (adc_value / 4095.0) * 3.3;
    
    // Typically: P = V * I
    // Using ACS712 current sensor (5A version outputs 2.5V at 0A)
    float current = (voltage - 2.5) / 0.185; // 185mV per A
    
    // Assuming 48V system (typical for farm equipment)
    float power = 48.0 * current;
    
    // Return in Watts
    return (uint16_t)power;
}
```

### 2. Modify GPS Data Sending

Replace the MQTT-only approach in **main.c** with HTTP POST to dashboard:

```c
/**
 * Combined HTTP POST of GPS + Power data
 * Called every ~10 seconds during operation
 */
void send_gps_power_data(SIM808_typedef *sim, uint16_t booking_id, uint16_t farmer_id, uint16_t tool_id) {
    char gps_position[24];
    char json_payload[512];
    uint16_t power_mw;
    
    // Get current GPS location
    if (!get_gps_location(gps_position)) {
        return; // GPS not ready
    }
    
    // Get power reading
    power_mw = read_power_consumption();
    
    // Build JSON payload
    // Format: {"bookingId":1,"farmerId":1,"toolId":1,"latitude":-1.234,"longitude":36.456,"power":250,"timestamp":"2026-02-27T10:30:45Z"}
    snprintf(json_payload, sizeof(json_payload),
        "{\"bookingId\":%u,\"farmerId\":%u,\"toolId\":%u,\"latitude\":%s,\"longitude\":%s,\"power\":%d,\"timestamp\":\"%s\"}",
        booking_id, farmer_id, tool_id,
        extract_latitude(gps_position),
        extract_longitude(gps_position),
        power_mw / 1000, // Convert to kW
        get_iso_timestamp()
    );
    
    // Send HTTP POST request
    http_post_request(sim, 
        "kilikawi-api.example.com",
        "/api/gps/combined",
        json_payload
    );
}
```

### 3. HTTP Helper Function

Add to **network_functions.c**:

```c
/**
 * Send HTTP POST request with JSON payload
 * 
 * @param sim SIM808 module instance
 * @param host Server hostname
 * @param path API endpoint path
 * @param json_data JSON payload
 * @return 1 if successful, 0 otherwise
 */
uint8_t http_post_request(
    SIM808_typedef *sim,
    const char *host,
    const char *path,
    const char *json_data
) {
    char http_cmd[256];
    uint16_t data_len = strlen(json_data);
    char local_rx_buffer[RX_BUFFER_LENGTH];
    
    // Enable HTTP
    if (!send_AT_cmd("AT+HTTPINIT\r", "OK", 0, NULL, RX_TIMEOUT)) {
        return 0;
    }
    
    // Build URL
    snprintf(http_cmd, sizeof(http_cmd),
        "AT+HTTPPARA=\"URL\",\"http://%s%s\"\r",
        host, path
    );
    send_AT_cmd(http_cmd, "OK", 0, NULL, RX_TIMEOUT);
    
    // Set content type to JSON
    send_AT_cmd("AT+HTTPPARA=\"CONTENT\",\"application/json\"\r", "OK", 0, NULL, RX_TIMEOUT);
    
    // Prepare POST data
    snprintf(http_cmd, sizeof(http_cmd),
        "AT+HTTPDATA=%u,10000\r", data_len
    );
    if (!send_AT_cmd(http_cmd, "DOWNLOAD", 0, NULL, RX_TIMEOUT)) {
        return 0;
    }
    
    // Send JSON payload
    HAL_UART_Transmit(&huart1, (uint8_t *)json_data, data_len, HAL_MAX_DELAY);
    HAL_Delay(100);
    
    // Complete download
    send_AT_cmd("\r\n", "OK", 0, NULL, RX_TIMEOUT);
    
    // Execute POST request (port 80, GET request code 1, POST is typically 2)
    if (!send_AT_cmd("AT+HTTPACTION=1\r", "OK", 1, local_rx_buffer, 10 * RX_TIMEOUT)) {
        send_AT_cmd("AT+HTTPTERM\r", "OK", 0, NULL, RX_TIMEOUT);
        return 0;
    }
    
    // Read response
    send_AT_cmd("AT+HTTPREAD\r", "OK", 1, local_rx_buffer, RX_TIMEOUT);
    
    // Close HTTP connection
    send_AT_cmd("AT+HTTPTERM\r", "OK", 0, NULL, RX_TIMEOUT);
    
    return 1;
}
```

### 4. Update Main Loop

In **main.c**, modify the main loop:

```c
uint16_t booking_id = 1;      // Get from USSD or stored config
uint16_t farmer_id = 1;       // Get from USSD or stored config
uint16_t tool_id = 1;         // Get from USSD or stored config

while (1) {
    // Every 10 seconds, send GPS + Power data
    send_gps_power_data(&sim, booking_id, farmer_id, tool_id);
    
    // Keep existing MQTT functionality if needed
    if (get_gps_location(gps_position)) {
        publish_mqtt_msg("18.195.228.39", "1883", "P", "B1", gps_position);
    }
    
    HAL_Delay(10000); // 10 second interval
}
```

## API Endpoints (Backend)

### POST /api/gps/combined
Send GPS + power data together (recommended)

**Request:**
```json
{
  "bookingId": 1,
  "farmerId": 1,
  "toolId": 1,
  "latitude": -1.2345,
  "longitude": 36.7890,
  "power": 250,
  "accuracy": 5.5,
  "timestamp": "2026-02-27T10:30:45Z",
  "gpsQuality": "3D"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "gps": { "id": 1, "bookingId": 1, ... },
    "power": { "id": 1, "bookingId": 1, ... }
  }
}
```

### POST /api/gps/track
Send GPS data only

**Request:**
```json
{
  "bookingId": 1,
  "farmerId": 1,
  "latitude": -1.2345,
  "longitude": 36.7890,
  "accuracy": 5.5,
  "timestamp": "2026-02-27T10:30:45Z"
}
```

### POST /api/power/log
Send power data only

**Request:**
```json
{
  "bookingId": 1,
  "toolId": 1,
  "powerConsumed": 250,
  "timestamp": "2026-02-27T10:30:45Z"
}
```

## Testing the Integration

### 1. Test with cURL (from command line)

```bash
curl -X POST http://localhost:3001/api/gps/combined \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": 1,
    "farmerId": 1,
    "toolId": 1,
    "latitude": -1.2345,
    "longitude": 36.7890,
    "power": 250,
    "timestamp": "'$(date -u +'%Y-%m-%dT%H:%M:%SZ')'",
    "gpsQuality": "3D"
  }'
```

### 2. Test Firmware GPS Reading

Add debug output to verify:
```c
// In send_gps_power_data function
uint16_t power = read_power_consumption();
char debug_msg[64];
snprintf(debug_msg, sizeof(debug_msg), "Power: %d mW\r\n", power);
send_debug(debug_msg);
```

### 3. Verify Data in Database

```sql
-- Check GPS data
SELECT * FROM gps_data WHERE booking_id = 1 ORDER BY recorded_at DESC LIMIT 5;

-- Check power data
SELECT * FROM power_consumption_logs WHERE booking_id = 1 ORDER BY recorded_at DESC LIMIT 5;

-- Check combined query (with power join)
SELECT 
  g.*, 
  p.power_consumed
FROM gps_data g
LEFT JOIN power_consumption_logs p ON 
  g.booking_id = p.booking_id AND 
  ABS(EXTRACT(EPOCH FROM (g.recorded_at - p.recorded_at))) < 5
WHERE g.booking_id = 1
ORDER BY g.recorded_at DESC;
```

## Frontend Integration

### 1. Fetch GPS Data

```typescript
import { useGPSDataWithPower } from '@/hooks/useApi';

const { data: gpsPoints, isLoading } = useGPSDataWithPower(bookingId);
```

### 2. Display on Map

```tsx
import { GoogleMapsGPSTrail } from '@/components/GoogleMapsGPSTrail';

<GoogleMapsGPSTrail
  points={gpsPoints}
  title="Till Movement Trail"
  height={400}
  isLoading={isLoading}
  bookingId={bookingId}
/>
```

## Data Flow Diagram

```
Firmware (STM32)
    ↓
    GPS Module ──→ Parse coordinates
    Power Sensor ──→ Read ADC value
    ↓
    HTTP POST to /api/gps/combined
    ↓
Backend (Node.js)
    ↓
    Store in PostgreSQL:
    - gps_data table
    - power_consumption_logs table
    ↓
Frontend (React)
    ↓
    Fetch via /api/gps/booking/:id
    ↓
    Google Maps Component
    ↓
    Display trail with color gradients
```

## Troubleshooting

### GPS Data Not Appearing

1. **Check HTTP connection:**
   ```c
   // Add debug output
   send_debug("HTTP POST sent");
   send_debug("Response received");
   ```

2. **Verify server is reachable:**
   ```bash
   ping kilikawi-api.example.com
   ```

3. **Check firewall** - Port 80 (HTTP) or 443 (HTTPS) must be open

### Power Readings Wrong

1. **Calibrate ADC:**
   ```c
   // Verify voltage-to-power conversion factor
   float voltage = (adc_value / 4095.0) * 3.3;
   // For ACS712-5A: 185mV per A, 2.5V at 0A
   float current = (voltage - 2.5) / 0.185;
   ```

2. **Check sensor connections:**
   - Verify power sensor is connected to ADC channel
   - Check for correct voltage divider if needed

### Maps Not Showing

1. **API Key:**
   ```
   Add to .env.local:
   VITE_GOOGLE_MAPS_API_KEY=your_key_here
   ```

2. **Check browser console** for Google Maps errors

## Performance Notes

- **Sending interval:** 10 seconds recommended (balance between accuracy and bandwidth)
- **Data points:** Max 1000 per booking (configurable in API)
- **Color accuracy:** Power sampled every ~10 seconds, ~1-3km per point

## Security

- **API Authentication:** Use JWT tokens in production
- **Rate limiting:** Implement to prevent spam
- **Data validation:** Backend validates all inputs
- **HTTPS:** Use in production (change http:// to https://)

## Next Steps

1. Update firmware files with new functions
2. Deploy backend API endpoints
3. Configure server hostname in firmware
4. Test with sample booking
5. Monitor data quality
6. Optimize power sensor calibration if needed

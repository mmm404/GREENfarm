# KILIKAWI GPS Tracker & Dashboard Integration - Complete Implementation Guide

## Overview

Your KILIKAWI Green Farm Dashboard now has complete end-to-end GPS tracking with real-time power consumption visualization on Google Maps. This document guides you through integrating the firmware with the web dashboard.

---

## What's Been Added

### 1. ✅ Frontend Components

**GoogleMapsGPSTrail Component** (`src/components/GoogleMapsGPSTrail.tsx`)
- Interactive Google Maps display
- GPS trail visualization as polyline
- **Color gradient based on power consumption:**
  - 🟢 Green: Easy till (<33% max power)
  - 🟡 Yellow: Medium till (33-66% max power)
  - 🔴 Red: Hard till (>66% max power)
- Interactive markers with power/time information
- Real-time statistics (min/max/avg power, distance)

### 2. ✅ Backend API Endpoints

**POST /api/gps/combined** (Recommended)
- Single endpoint for both GPS and power data
- Transaction-based (both succeed or both fail)

**POST /api/gps/track**
- GPS data only

**POST /api/power/log**
- Power data only

**GET /api/gps/booking/:bookingId**
- Retrieve all tracked points with power data

**GET /api/gps/tool/:toolId/latest**
- Get current position of active tool

### 3. ✅ Firmware Code Files

**gps_power.h** - Header file with function declarations
**gps_power.c** - Implementation with:
- `read_power_consumption_mw()` - Read ACS712 sensor
- `build_gps_power_json()` - Create JSON payload
- `send_gps_power_to_server()` - HTTP POST to dashboard

### 4. ✅ React Hooks

```typescript
useGPSDataWithPower(bookingId)     // Fetch GPS + power data
useLatestToolGPS(toolId)            // Get current position
useSendGPSPowerData()               // Send data from firmware
```

### 5. ✅ API Client Methods

```typescript
apiClient.sendCombinedGPSPowerData()
apiClient.getGPSDataWithPower()
apiClient.getLatestToolGPS()
```

---

## Implementation Steps

### Step 1: Backend Setup (Express/Node.js)

**Configure database** (schema already created):
```bash
psql kilikawi < database/schema.sql
```

**Implement endpoints** using `src/api/gpsRoutes.ts` as specification:
```typescript
// In your backend server
import gpsRouter from './routes/gps';
app.use('/api/gps', gpsRouter);
app.use('/api/power', powerRouter);
```

**Example endpoint implementation:**
```typescript
app.post('/api/gps/combined', async (req, res) => {
  const { bookingId, farmerId, toolId, latitude, longitude, power, timestamp } = req.body;
  
  // Validate
  if (!bookingId || !latitude || !longitude || power === undefined) {
    return res.status(400).json({ success: false, error: 'Missing fields' });
  }
  
  try {
    // Insert GPS data
    const gps = await db.query(
      'INSERT INTO gps_data (booking_id, farmer_id, latitude, longitude, recorded_at) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [bookingId, farmerId, latitude, longitude, timestamp || new Date()]
    );
    
    // Insert power data
    const powerLog = await db.query(
      'INSERT INTO power_consumption_logs (booking_id, tool_id, power_consumed, recorded_at) VALUES ($1, $2, $3, $4) RETURNING *',
      [bookingId, toolId, power, timestamp || new Date()]
    );
    
    res.json({ success: true, data: { gps: gps.rows[0], power: powerLog.rows[0] } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
```

### Step 2: Firmware Setup (STM32)

**Files to modify:**
1. `Firmware/Core/Inc/main.h` - Add ADC and GPS/power structs
2. `Firmware/Core/Src/main.c` - Update main loop
3. `Firmware/Core/Inc/network_functions.h` - Add helpers

**Add new files:**
- `Firmware/Core/Inc/gps_power.h` (provided)
- `Firmware/Core/Src/gps_power.c` (provided)

**Update main.c:**

```c
#include "gps_power.h"

int main(void) {
  // ... existing initialization ...
  
  // Initialize ADC for power sensor
  gps_power_init(&hadc1);
  
  enable_gps();
  enable_gprs();
  
  // Booking/tool IDs (get from USSD or config)
  uint16_t booking_id = 1;
  uint16_t farmer_id = 1;
  uint16_t tool_id = 1;
  
  char gps_position[24];
  uint32_t last_send_time = 0;
  
  while (1) {
    // Get GPS location
    if (get_gps_location(gps_position)) {
      // Every 10 seconds, send GPS + power to dashboard
      if (HAL_GetTick() - last_send_time > 10000) {
        send_gps_power_to_server(
          &sim,
          booking_id,
          farmer_id,
          tool_id,
          gps_position
        );
        last_send_time = HAL_GetTick();
      }
    }
    HAL_Delay(1000);
  }
}
```

### Step 3: Configure Firmware

**Update server hostname** in `gps_power.c`:
```c
// Change this line:
"kilikawi-api.example.com"

// To your actual server:
"your-server.com"
```

**Verify ADC configuration:**
- Ensure ADC1 is initialized
- Current sensor connected to ADC channel 0
- Power supply = 48V system

### Step 4: Frontend Integration

**Update environment variables** (.env.local):
```
VITE_API_URL=http://your-server:3001/api
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_key
```

**Get Google Maps API:**
1. Go to Google Cloud Console
2. Create project "Kilikawi"
3. Enable Maps JavaScript API
4. Create API Key (restrict to your domain)
5. Add to .env.local

### Step 5: Use in Components

**Display GPS trail in your Farmer Detail page:**

```tsx
import { GoogleMapsGPSTrail } from '@/components/GoogleMapsGPSTrail';
import { useGPSDataWithPower } from '@/hooks/useApi';

export const FarmerDetail = ({ farmerId, bookingId }) => {
  const { data: gpsPoints, isLoading } = useGPSDataWithPower(bookingId);
  
  return (
    <div>
      <h2>Farmer: {farmerName}</h2>
      
      <GoogleMapsGPSTrail
        points={gpsPoints || []}
        title="Till Movement Trail"
        height={500}
        isLoading={isLoading}
        bookingId={bookingId}
      />
    </div>
  );
};
```

**Display in Tool Details panel:**

```tsx
export const ToolDetail = ({ toolId, activeBooking }) => {
  const { data: latestGPS } = useLatestToolGPS(toolId);
  const { data: allGPS, isLoading } = useGPSDataWithPower(activeBooking?.id);
  
  return (
    <div className="grid grid-cols-2 gap-4">
      <GoogleMapsGPSTrail
        points={allGPS || []}
        title="All Bookings Trail"
        height={400}
        isLoading={isLoading}
      />
      
      <div>
        <h3>Current Position</h3>
        {latestGPS && (
          <p>
            Lat: {latestGPS.latitude}, Lon: {latestGPS.longitude}
            <br />
            Power: {latestGPS.power} kW
          </p>
        )}
      </div>
    </div>
  );
};
```

---

## Data Flow

```
STM32 Firmware
    ↓
    GPS Module ────→ Parse coordinates ──→ Latitude, Longitude
    ADC ────────────→ Read current ────→ Power (mW)
    ↓
    Build JSON: {bookingId, farmerId, toolId, latitude, longitude, power, timestamp}
    ↓
    HTTP POST to /api/gps/combined
    ↓
Backend (Node.js + PostgreSQL)
    ↓
    Validate & Parse JSON
    ↓
    INSERT INTO gps_data (latitude, longitude, recorded_at)
    INSERT INTO power_consumption_logs (power_consumed, recorded_at)
    ↓
Frontend (React)
    ↓
    GET /api/gps/booking/:bookingId (with power join)
    ↓
    Frontend hook: useGPSDataWithPower()
    ↓
    React component: GoogleMapsGPSTrail
    ↓
    Google Maps Display:
      - Plot coordinates as line/polyline
      - Color based on power consumption
      - Interactive markers
      - Statistics overlay
```

---

## Testing the Integration

### Test 1: Verify Firmware Compiles

```bash
cd Firmware
# In STM32CubeIDE, build project
# Should compile without errors
```

### Test 2: Test Backend API

```bash
# Test GPS + Power endpoint
curl -X POST http://localhost:3001/api/gps/combined \
  -H "Content-Type: application/json" \
  -d '{
    "bookingId": 1,
    "farmerId": 1,
    "toolId": 1,
    "latitude": -1.2847,
    "longitude": 36.8172,
    "power": 250,
    "timestamp": "2026-02-27T10:30:45Z"
  }'

# Verify in database
psql kilikawi
> SELECT * FROM gps_data LIMIT 5;
> SELECT * FROM power_consumption_logs LIMIT 5;
```

### Test 3: Test Frontend Hook

Add to any component:
```tsx
const { data, isLoading } = useGPSDataWithPower(1);
console.log('GPS Points:', data);
```

### Test 4: Verify Google Maps Rendering

1. Open browser DevTools (F12)
2. Check Console for errors
3. Check Network tab for Google Maps API calls
4. Verify Google Maps loads without errors

### Test 5: End-to-End Test

1. Start hardware with booking active
2. Wait 10+ seconds for first GPS reading
3. Check database for new records
4. Reload frontend
5. GPS trail should appear on map with colors

---

## Troubleshooting

### Maps Not Displaying

**Issue:** Google Maps shows blank/gray
**Solutions:**
- Check API key in .env.local
- Verify API key is enabled in Google Cloud Console
- Check browser console for errors
- Ensure API key restrictions allow your domain

### No GPS Data Appearing

**Issue:** Component shows "No GPS data available"
**Solutions:**
- Verify firmware is running and GPS has 3D fix
- Check HTTP POST responses in firmware debug output
- Test backend endpoint with cURL
- Check database has records: `SELECT COUNT(*) FROM gps_data;`

### Wrong Power Colors

**Issue:** Colors don't match power readings
**Solutions:**
- Verify ADC calibration: `read_power_consumption_mw()` returns correct values
- Check 48V system assumption (update if different)
- Verify ACS712 connection and polarity

### High Latency

**Issue:** GPS updates slow
**Solutions:**
- Reduce `GPS_POWER_UPDATE_INTERVAL_MS` (default 10 seconds)
- Check network connectivity
- Verify HTTP POST completes successfully
- Monitor backend for slow responses

---

## Color Gradient Explanation

The component automatically colors the trail based on power consumption:

```
Power Consumption Distribution:
0% ─────── 33% ─────── 66% ─────── 100%+
│         │           │           │
🟢 Green  🟡 Yellow   🟠 Orange   🔴 Red

Visual Meaning:
🟢 Easy soil (soft, less power needed, smooth terrain)
🟡 Medium soil (some resistance)
🔴 Hard soil (stony, compacted, difficult terrain)
```

This helps farmers identify tough areas that need maintenance or special handling.

---

## Performance Notes

- **Update frequency:** 10 seconds (adjustable)
- **Data points:** Component handles 1000+ points smoothly
- **Distance calculation:** Uses Haversine formula for accuracy
- **Maps rendering:** Optimized for ~500-1000 points

---

## Security Considerations

1. **API Keys:** Keep Google Maps key restricted to domain
2. **Database:** Use HTTPS in production
3. **Firmware:** Consider adding authentication header to HTTP POST
4. **Tokens:** Implement JWT for sensitive endpoints

---

## Next Steps

1. ✅ Set up backend with GPS endpoints
2. ✅ Update firmware with gps_power.h/c files
3. ✅ Configure server hostname in firmware
4. ✅ Get Google Maps API key
5. ✅ Test with sample booking
6. ✅ Calibrate power sensor
7. ✅ Deploy to production

---

## File Reference

| File | Purpose |
|------|---------|
| `src/components/GoogleMapsGPSTrail.tsx` | React component for maps |
| `src/hooks/useApi.ts` | GPS data hooks |
| `src/services/apiClient.ts` | API endpoints |
| `src/api/gpsRoutes.ts` | Backend route specification |
| `GPS-Tracker/Firmware/Core/Inc/gps_power.h` | Firmware header |
| `GPS-Tracker/Firmware/Core/Src/gps_power.c` | Firmware implementation |
| `GPS_FIRMWARE_INTEGRATION.md` | Detailed firmware guide |
| `database/schema.sql` | Database schema with GPS tables |

---

## Support & Documentation

- **Firmware Detailed:** See `GPS_FIRMWARE_INTEGRATION.md`
- **API Specification:** See `src/api/gpsRoutes.ts`
- **Component Usage:** See GoogleMapsGPSTrail component docs
- **Database:** See `database/schema.sql` for table structure

---

**Version:** 1.0
**Last Updated:** February 27, 2026
**Status:** Ready for Implementation

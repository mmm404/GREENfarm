# KILIKAWI Green Farm Dashboard - Complete Implementation Guide

## Overview

This document provides a complete implementation guide for adding all features to the KILIKAWI Green Farm Dashboard, including database setup, backend services, and frontend integration.

## Quick Start

### 1. Frontend Setup (Already Partially Complete)

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend has been enhanced with:
- ✅ New types for all data models
- ✅ API client with comprehensive endpoints
- ✅ State management store (Zustand)
- ✅ Real-time billing calculator
- ✅ Export service (CSV/PDF)
- ✅ Chat service with WebSocket support
- ✅ Authentication service
- ✅ Custom React hooks for data fetching
- ✅ New components for charts, billing, and alerts

### 2. Backend Setup (REQUIRED)

You need to create a Node.js backend server. See `BACKEND_SETUP.md` for full details.

**Backend architecture:**
- Express.js or similar
- PostgreSQL (primary database)
- Redis (caching)
- InfluxDB (time-series data)
- Socket.io (real-time updates)

## Feature Implementation Checklist

### ✅ Completed Frontend Features

- [x] Type definitions for all data models
- [x] API client with all endpoints
- [x] Authentication service
- [x] Real-time billing calculator
- [x] Export service (CSV/PDF)
- [x] Chat service (WebSocket ready)
- [x] State management store
- [x] Database schema
- [x] Environment configuration

### 🚀 Features Ready for Backend Implementation

#### 1. Authentication & User Management
**Status:** Frontend ready, backend needed

**Components needed:**
- Login/logout endpoints
- JWT token management
- Password reset flow
- Master admin verification
- User management endpoints

**Frontend:** Use `AuthService` from `src/services/authService.ts`

---

#### 2. Farmer Management
**Status:** Frontend ready, backend needed

**Database tables:** `farmers`, `blacklist`

**Endpoints needed:**
```
GET    /api/farmers
GET    /api/farmers/:id
POST   /api/farmers
PUT    /api/farmers/:id
POST   /api/farmers/:id/blacklist
POST   /api/farmers/:id/unblacklist
GET    /api/farmers/:id/bookings
```

**Frontend hooks:** `useFarmers()`, `useFarmer()`, `useAddFarmer()`

---

#### 3. Tool Management
**Status:** Frontend ready, backend needed

**Database tables:** `tools`

**Endpoints needed:**
```
GET    /api/tools
GET    /api/tools/:id
POST   /api/tools
PUT    /api/tools/:id
DELETE /api/tools/:id
GET    /api/tools/:id/bookings
```

**Frontend hooks:** `useTools()`, `useTool()`

---

#### 4. Booking System
**Status:** Frontend ready, backend needed

**Database tables:** `bookings`

**Endpoints needed:**
```
GET    /api/bookings
GET    /api/bookings/:id
POST   /api/bookings
PUT    /api/bookings/:id
GET    /api/farmers/:farmerId/bookings
GET    /api/tools/:toolId/bookings
```

**Key features:**
- Auto-update farmer status to "active" when booking created
- Calculate real-time billing
- Generate invoices automatically on completion

**Frontend hooks:** `useBookings()`, `useFarmerBookings()`

---

#### 5. Real-Time Billing System
**Status:** Fully ready (frontend only, calculates client-side)

**Service:** `BillingCalculator` in `src/services/billingService.ts`

**Usage:**
```typescript
import { BillingCalculator } from '@/services/billingService';

const billing = BillingCalculator.calculateBilling(
  powerConsumed,  // kWh
  areaCovered,    // acres
  tool,           // Tool object
  downPayment     // KES
);
```

**Component:** `<RealtimeBillingDisplay billing={billing} />`

---

#### 6. Power Consumption Tracking
**Status:** Frontend ready, backend needed

**Database:** `power_consumption_logs` (time-series in InfluxDB)

**Endpoints needed:**
```
GET    /api/bookings/:bookingId/power-consumption
POST   /api/bookings/:bookingId/power-consumption
```

**Real-time:** WebSocket events for live updates

**Frontend hook:** `useRealtimeBilling(bookingId)`

---

#### 7. GPS Tracking
**Status:** Frontend ready, backend needed

**Database:** `gps_data` (time-series in InfluxDB)

**Endpoints needed:**
```
GET    /api/bookings/:bookingId/gps-data
POST   /api/bookings/:bookingId/gps-data
```

**Package:** `react-leaflet` for map visualization

**Frontend hook:** `useGPSData(bookingId)`

---

#### 8. Invoice Management
**Status:** Frontend ready (PDF/HTML generation), backend needed

**Database tables:** `invoices`

**Endpoints needed:**
```
GET    /api/invoices
GET    /api/invoices/:id
POST   /api/invoices/generate
GET    /api/invoices/:id/download
```

**Frontend service:** `ExportService` for PDF generation
- `ExportService.generateInvoiceHTML(invoice, farmerName)`
- `ExportService.printInvoice(invoice, farmerName)`
- `ExportService.downloadInvoiceAsHTML(invoice, farmerName)`

**Auto-generate:** When booking completes, create invoice automatically

---

#### 9. M-Pesa Payment Integration
**Status:** API client ready, backend integration needed

**Service:** Integrate with M-Pesa Daraja API

**Endpoints needed:**
```
POST   /api/payments/initiate
GET    /api/payments/:transactionId/status
POST   /api/payments/callback (webhook)
```

**USSD Flow:**
1. Farmer dials USSD code
2. Select tool and booking dates
3. System calculates down payment (typically 20%)
4. Send STK push to farmer's phone
5. Farmer confirms payment
6. Update booking status to "active"
7. Update farmer status to "active"

**Frontend:** Use `apiClient.initiatePayment(bookingId, amount)`

---

#### 10. Chat & Messaging
**Status:** Frontend ready with WebSocket support

**Service:** `chatService` in `src/services/chatService.ts`

**Database:** `messages` table

**Real-time:** Socket.io WebSocket connection

**Setup:**
```typescript
import { chatService } from '@/services/chatService';

// Connect when user logs in
await chatService.connect(accessToken);

// Listen to messages
chatService.on('message:new', (message) => {
  // Handle new message
});

// Send message
chatService.sendMessage(receiverId, 'Hello!');

// Disconnect when user logs out
chatService.disconnect();
```

---

#### 11. Blacklist Management
**Status:** Frontend ready, backend needed

**Database:** `blacklist` table

**Endpoints needed:**
```
GET    /api/blacklist
POST   /api/farmers/:farmerId/blacklist
POST   /api/farmers/:farmerId/unblacklist
```

**Flow:**
1. Admin selects farmer from list
2. Click three-dot menu → Blacklist
3. Enter national ID confirmation
4. Add blacklist reason
5. Farmer moved to blacklist
6. Show in Options page

**Frontend hook:** `useBlacklistedFarmer()`, `useBlacklist()`

---

#### 12. Maintenance Alerts
**Status:** Frontend ready with automatic detection

**Component:** `<MaintenanceAlert tool={tool} />`

**Logic:**
- Monitor power consumption rate
- If average exceeds threshold (default 500kW), flag for maintenance
- Show alert icon on tool list
- Create audit log entry

**Automatic detection:** `BillingCalculator.checkMaintenanceNeeded()`

---

#### 13. Data Export
**Status:** Fully ready (frontend)

**Service:** `ExportService` in `src/services/exportService.ts`

**Features:**
- Export farmers to CSV
- Export tools to CSV
- Export bookings to CSV
- Generate invoice PDF
- Print reports

**Backend endpoints needed:**
```
GET    /api/export/farmers
GET    /api/export/tools
GET    /api/export/bookings
```

---

#### 14. User Management (Master Admin Only)
**Status:** Frontend ready, backend needed

**Database:** `users` table

**Endpoints needed:**
```
GET    /api/users
POST   /api/users
PUT    /api/users/:id
DELETE /api/users/:id
POST   /api/auth/verify-password (for master password)
```

**Features:**
- Add admin users
- Change passwords
- Remove users
- View login history
- Monitor blacklisting actions

---

#### 15. Audit Logging
**Status:** Frontend ready, backend needed

**Database:** `audit_logs` table

**Endpoints needed:**
```
GET    /api/audit-logs (with filters)
```

**What to log:**
- User login/logout
- Farmer added/removed/blacklisted
- Tool added/removed
- Bookings created/completed
- Payments processed
- Exports generated
- Admin actions

---

## Implementation Priority

### Phase 1 (Critical - Must have)
1. Backend server setup
2. PostgreSQL database
3. Authentication service
4. Farmer CRUD operations
5. Booking system
6. Invoice generation
7. M-Pesa payment integration

### Phase 2 (Important)
1. Real-time updates (WebSocket/Socket.io)
2. Power consumption tracking
3. GPS tracking
4. Chat messaging
5. Maintenance alerts
6. User management

### Phase 3 (Enhancement)
1. Advanced analytics
2. Email notifications
3. Mobile app
4. API documentation
5. Performance optimization

## Database Initialization

```bash
# Run the schema to create all tables
psql kilikawi < database/schema.sql

# Verify tables
psql kilikawi -c "\dt"
```

## Environment Variables

### Frontend (.env.local)
```
VITE_API_URL=http://localhost:3001/api
VITE_GOOGLE_MAPS_API_KEY=xxx
```

### Backend (.env)
See `.env.example` for all variables

## Testing the Integration

### 1. Test Authentication
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@kilikawi.com","password":"password"}'
```

### 2. Test Farmer Creation
```bash
curl -X POST http://localhost:3001/api/farmers \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "nationalId": "12345678",
    "phoneNumber": "254700000000",
    "location": "Nairobi"
  }'
```

### 3. Test Billing Calculation (Frontend)
```typescript
import { BillingCalculator } from '@/services/billingService';

const billing = BillingCalculator.calculateBilling(
  100,  // 100 kWh
  5,    // 5 acres
  tool, // Tool object
  0     // No down payment
);
console.log(billing.totalCost); // Should show KES calculation
```

## Frontend Component Usage Examples

### Real-Time Billing Display
```tsx
import { RealtimeBillingDisplay } from '@/components/RealtimeBillingDisplay';
import { BillingCalculator } from '@/services/billingService';

const booking = { /* ... */ };
const tool = { /* ... */ };

const billing = BillingCalculator.calculateBilling(
  booking.totalPowerConsumed,
  booking.areaCovered,
  tool,
  booking.downPayment
);

<RealtimeBillingDisplay billing={billing} isActive={true} />
```

### Power Consumption Chart
```tsx
import { PowerConsumptionChart } from '@/components/PowerConsumptionChart';
import { useRealtimeBilling } from '@/hooks/useApi';

const { powerConsumed } = useRealtimeBilling(bookingId);

<PowerConsumptionChart
  data={powerData}
  title="Tool Power Usage"
/>
```

### Maintenance Alert
```tsx
import { MaintenanceAlert } from '@/components/MaintenanceAlert';

<MaintenanceAlert
  tool={tool}
  powerConsumptionData={powerHistory}
/>
```

## Common Integration Points

### When User Logs In
1. Store JWT token
2. Initialize WebSocket for chat: `chatService.connect(token)`
3. Fetch user profile
4. Load active farmers list
5. Load notifications/messages

### When Farmer Booking Starts
1. Update farmer status to "active"
2. Create invoice record
3. Start power/GPS tracking
4. Begin real-time billing calculation
5. Emit WebSocket event for live updates

### When Booking Completes
1. Stop tracking
2. Calculate final costs
3. Generate invoice
4. Update farmer status based on other active bookings
5. Send invoice to farmer
6. Initiate payment request (STK push)

### When Payment Received
1. Update booking payment status
2. Update invoice status
3. Log audit entry
4. Send confirmation SMS/email
5. Update farmer/tool statistics

## Performance Considerations

1. **Real-time Billing:** Calculate client-side to reduce server load
2. **GPS Data:** Store in InfluxDB for efficient time-series queries
3. **Caching:** Use Redis for active farmers, user sessions, temp calculations
4. **Pagination:** Always paginate API responses (default 10-20 items)
5. **Indexes:** Database indexes are already in schema.sql

## Troubleshooting

### API Endpoints Not Working
- Check backend is running: `http://localhost:3001`
- Check `VITE_API_URL` in `.env.local`
- Check CORS configuration in backend

### WebSocket Not Connecting
- Check Socket.io server is running
- Check auth token is valid
- Check browser console for errors
- Check firewall/proxy settings

### Payment Integration Issues
- Verify M-Pesa credentials in backend `.env`
- Check callback URL is accessible
- Test with M-Pesa sandbox first
- Monitor backend logs for webhook errors

### Database Connection Issues
- Verify PostgreSQL is running
- Check DATABASE_URL in backend `.env`
- Verify schema is initialized
- Check user permissions

## Next Steps

1. **Set up backend server** (Express.js or Node.js): See BACKEND_SETUP.md
2. **Initialize PostgreSQL** with schema.sql
3. **Implement API endpoints** using types from src/types/index.ts
4. **Test each endpoint** with provided examples
5. **Integrate M-Pesa** for payments
6. **Set up WebSocket** for real-time updates
7. **Test end-to-end** flows
8. **Deploy to production** with proper security

## Support

For issues or questions, refer to:
- `BACKEND_SETUP.md` - Backend infrastructure
- `src/services/` - Service implementations
- `src/components/` - UI components
- `database/schema.sql` - Database schema
- Type definitions in `src/types/index.ts`

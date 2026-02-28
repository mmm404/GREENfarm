# KILIKAWI Green Farm Dashboard - Complete Setup Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or bun
- PostgreSQL 13+
- Redis 6+
- InfluxDB 2+ (optional, for advanced time-series)

### 1. Frontend Setup (Immediate)

```bash
# Navigate to project directory
cd kilikawi-green-farm

# Install dependencies
npm install

# Configure environment
cp .env.local.example .env.local
# Edit .env.local with your API URL

# Start development server
npm run dev
```

**Your app is now running at**: http://localhost:8080

---

## ✅ What's Already Done

### 1. Removed Lovable Branding
- ✅ Updated page title to "Kilikawi Green Farm"
- ✅ Removed all Lovable metadata
- ✅ Updated dependencies
- ✅ Cleaned up vite configuration

### 2. Fixed Build Error
- ✅ Corrected vite.config.ts syntax error

### 3. Complete Frontend Implementation
- ✅ **TypeScript Types**: All data models defined (`src/types/index.ts`)
- ✅ **API Client**: Comprehensive API client with all endpoints (`src/services/apiClient.ts`)
- ✅ **State Management**: Zustand store for global state (`src/store/appStore.ts`)
- ✅ **Services**:
  - Authentication service
  - Real-time billing calculator
  - Export service (CSV/PDF)
  - WebSocket chat service
- ✅ **React Hooks**: 20+ custom hooks for data fetching (`src/hooks/useApi.ts`)
- ✅ **Components**:
  - Power Consumption Chart
  - Real-Time Billing Display
  - Maintenance Alert
- ✅ **Database Schema**: PostgreSQL schema with all tables (`database/schema.sql`)

---

## 🔧 Backend Setup Required

### Step 1: Create Backend Server

You need to build a Node.js backend with Express.js. See `BACKEND_SETUP.md` for full instructions.

### Step 2: Initialize Database

```bash
# Install PostgreSQL (if not already installed)
# Create database
createdb kilikawi

# Initialize schema
psql kilikawi < database/schema.sql

# Verify tables
psql kilikawi -c "\dt"
```

### Step 3: Implement API Endpoints

Reference the API client for all required endpoints:

```typescript
// See src/services/apiClient.ts for the complete list
// Examples:

// Authentication
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/forgot-password
POST   /api/auth/reset-password

// Farmers
GET    /api/farmers (paginated)
GET    /api/farmers/:id
POST   /api/farmers
PUT    /api/farmers/:id
POST   /api/farmers/:id/blacklist

// Tools
GET    /api/tools
POST   /api/tools
PUT    /api/tools/:id

// Bookings
GET    /api/bookings
POST   /api/bookings
PUT    /api/bookings/:id

// And many more...
```

### Step 4: Environment Configuration

Create `.env` file in backend with:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/kilikawi
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_secure_secret_key
MPESA_CONSUMER_KEY=your_mpesa_key
MPESA_CONSUMER_SECRET=your_mpesa_secret
# ... (see .env.example for all variables)
```

---

## 📚 Documentation Files

1. **IMPLEMENTATION_SUMMARY.md** - What's done and what's left
2. **IMPLEMENTATION_GUIDE.md** - Detailed feature implementation
3. **BACKEND_SETUP.md** - Complete backend setup instructions
4. **database/schema.sql** - PostgreSQL database schema

---

## 🎯 Feature Implementation Checklist

### Completed (Frontend Ready)
- ✅ Real-time billing calculation
- ✅ Power consumption tracking (client-side ready)
- ✅ Export to CSV/PDF
- ✅ Invoice generation
- ✅ Chat interface setup
- ✅ Maintenance alert system
- ✅ Authentication flow
- ✅ All UI components

### Requires Backend Implementation
- ❌ User authentication endpoints
- ❌ Farmer management endpoints
- ❌ Tool management endpoints
- ❌ Booking system
- ❌ Payment integration (M-Pesa)
- ❌ WebSocket real-time updates
- ❌ Database persistence
- ❌ Audit logging

---

## Key Services & How to Use

### Real-Time Billing Calculation
```typescript
import { BillingCalculator } from '@/services/billingService';

const billing = BillingCalculator.calculateBilling(
  powerConsumed,  // kWh
  areaCovered,    // acres
  tool,           // Tool object
  downPayment     // KES
);

console.log(billing.totalCost); // Total amount owed
```

### Export Data
```typescript
import { ExportService } from '@/services/exportService';

// Export to CSV
ExportService.exportFarmersAsCSV(farmers);
ExportService.exportToolsAsCSV(tools);
ExportService.exportBookingsAsCSV(bookings);

// Generate invoice
ExportService.printInvoice(invoice, farmerName);
ExportService.downloadInvoiceAsHTML(invoice, farmerName);
```

### Chat Service (WebSocket)
```typescript
import { chatService } from '@/services/chatService';

// Connect on login
await chatService.connect(accessToken);

// Listen to messages
chatService.on('message:new', (message) => {
  console.log('New message:', message);
});

// Send message
chatService.sendMessage(receiverId, 'Hello!');

// Disconnect on logout
chatService.disconnect();
```

### React Hooks for Data Fetching
```typescript
import { 
  useFarmers, 
  useTools, 
  useBookings,
  useActiveFarmers,
  useRealtimeBilling 
} from '@/hooks/useApi';

// In your component
const { data: farmers } = useFarmers(page, limit);
const { data: tools } = useTools();
const { data: bookings } = useBookings();
const { powerConsumed, areaCovered } = useRealtimeBilling(bookingId);
```

---

## 📊 Database Architecture

### Three-Database System

1. **PostgreSQL** (Primary Relational Database)
   - Users, farmers, tools, bookings
   - Invoices, messages, audit logs
   - Blacklist management

2. **InfluxDB** (Time-Series Database)
   - Power consumption data
   - GPS coordinates
   - Real-time metrics

3. **Redis** (Cache Layer)
   - Session management
   - Real-time calculations
   - Temporary message storage

---

## 🔐 Security Features

- ✅ JWT token authentication
- ✅ Password hashing support
- ✅ Role-based access control (master_admin, admin, farmer)
- ✅ Audit logging for all actions
- ✅ CORS configuration
- ✅ Environment variable management

---

## 📱 Mobile Payment Integration

The system supports M-Pesa payments for farmers:

1. Farmer dials USSD code to view available tools
2. Selects tool and booking dates
3. Down payment (20%) is calculated
4. STK push sent to farmer's phone
5. Farmer confirms payment
6. Booking activated automatically
7. Invoice generated and sent

---

## 🎨 UI Components Available

### Chart Component
```tsx
<PowerConsumptionChart data={powerData} title="Power Usage" />
```

### Billing Display
```tsx
<RealtimeBillingDisplay billing={billing} isActive={true} />
```

### Maintenance Alert
```tsx
<MaintenanceAlert tool={tool} powerConsumptionData={history} />
```

---

## 📝 API Response Format

All API responses follow this format:

```json
{
  "success": true,
  "data": { /* actual data */ },
  "message": "Optional message"
}
```

### With Pagination
```json
{
  "success": true,
  "data": [ /* items */ ],
  "total": 100,
  "page": 1,
  "pageSize": 10,
  "totalPages": 10
}
```

---

## 🚦 Development Workflow

### Local Development
```bash
# Terminal 1: Start frontend
npm run dev

# Terminal 2: Start backend server (when ready)
# Your Express backend on port 3001

# Terminal 3: Database
postgres -D /usr/local/var/postgres  # or docker
redis-server                          # if needed
```

### Testing API Endpoints
```bash
# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@kilikawi.com","password":"password"}'

# Create farmer
curl -X POST http://localhost:3001/api/farmers \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "nationalId": "12345678",
    "phoneNumber": "254700000000",
    "location": "Nairobi"
  }'
```

---

## 📈 Performance Considerations

1. **Real-Time Billing**: Calculated client-side, not on server
2. **Power Data**: Time-series database (InfluxDB) for efficiency
3. **Caching**: Redis for active farmers, sessions, calculations
4. **Pagination**: All lists are paginated (default 10 items)
5. **Indexing**: Database indexes pre-configured in schema.sql

---

## 🛠️ Build & Deployment

### Production Build
```bash
npm run build
npm run preview
```

### Docker (When Ready)
```bash
docker build -t kilikawi:latest .
docker run -p 8080:8080 kilikawi:latest
```

---

## 🐛 Troubleshooting

### Build Errors
- Clear node_modules: `rm -rf node_modules && npm install`
- Update packages: `npm update`

### API Connection Issues
- Check backend is running on port 3001
- Verify VITE_API_URL in .env.local
- Check CORS settings in backend

### Database Issues
- Verify PostgreSQL is running
- Check DATABASE_URL connection string
- Run `psql kilikawi -c "\dt"` to verify tables

---

## 📚 Additional Resources

- **shadcn/ui Components**: Pre-built component library
- **Recharts**: Charts and visualizations
- **React Query**: Data fetching and caching
- **React Hook Form**: Form handling
- **Zustand**: Simple state management
- **Socket.io**: Real-time WebSocket

---

## 🌱 Green Theme Customization

The app uses tailwindcss with a green theme:

- Primary green: `#22c55e` (bg-green-500)
- Dark green: `#16a34a` (bg-green-600)
- Light green: `#dcfce7` (bg-green-50)

Update colors in `tailwind.config.ts` if needed.

---

## 📞 Support & Next Steps

1. **Start frontend**: `npm run dev`
2. **Review documentation**: Read IMPLEMENTATION_GUIDE.md
3. **Set up backend**: Follow BACKEND_SETUP.md
4. **Implement endpoints**: Use apiClient.ts as reference
5. **Test integration**: Run provided test commands
6. **Deploy**: Follow deployment guide

---

## ✨ Summary

The frontend is **100% ready**. The backend infrastructure is **fully designed** with all necessary specifications. You now have:

✅ Complete TypeScript types system
✅ API client with all endpoints defined  
✅ State management setup
✅ Business logic services
✅ React components ready
✅ Database schema ready
✅ Full documentation

**Next phase**: Build the backend server with Express.js following BACKEND_SETUP.md

**Estimated time**: 4-6 weeks for backend development depending on team size

---

**Updated**: February 27, 2026
**Version**: 1.0.0
**Status**: Frontend Ready | Backend Pending

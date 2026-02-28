# KILIKAWI - Developer Quick Reference

## Essential Files Location

| What | Where | Purpose |
|------|-------|---------|
| **API Endpoints** | `src/services/apiClient.ts` | All API routes and methods |
| **Type Definitions** | `src/types/index.ts` | All TypeScript interfaces |
| **Business Logic** | `src/services/` | Billing, export, chat, auth services |
| **React Hooks** | `src/hooks/useApi.ts` | Data fetching hooks |
| **State Management** | `src/store/appStore.ts` | Zustand global store |
| **UI Components** | `src/components/` | Reusable React components |
| **Database Schema** | `database/schema.sql` | PostgreSQL table definitions |
| **Environment Config** | `.env.example`, `.env.local` | Configuration variables |

---

## Quick Command Reference

```bash
# Frontend
npm run dev          # Start development server
npm run build        # Build for production
npm run lint         # Check code quality
npm run test         # Run tests

# Database
psql kilikawi < database/schema.sql    # Initialize database
psql kilikawi -c "\dt"                 # List all tables
```

---

## Common Import Patterns

### Hooks
```typescript
import { 
  useFarmers,
  useTools,
  useBookings,
  useRealtimeBilling,
  useMessages
} from '@/hooks/useApi';
```

### Services
```typescript
import { apiClient } from '@/services/apiClient';
import { BillingCalculator } from '@/services/billingService';
import { ExportService } from '@/services/exportService';
import { AuthService } from '@/services/authService';
import { chatService } from '@/services/chatService';
```

### Types
```typescript
import { 
  User, Farmer, Tool, Booking, Invoice, 
  BillingDetails, ChatMessage 
} from '@/types';
```

### Store
```typescript
import { useAppStore } from '@/store/appStore';

const { user, isAuthenticated, setUser } = useAppStore();
```

### Components
```typescript
import { PowerConsumptionChart } from '@/components/PowerConsumptionChart';
import { RealtimeBillingDisplay } from '@/components/RealtimeBillingDisplay';
import { MaintenanceAlert } from '@/components/MaintenanceAlert';
```

---

## Common Tasks

### Fetch Farmers List
```typescript
import { useFarmers } from '@/hooks/useApi';

const { data, isLoading, error } = useFarmers(page, limit);
// data.data = farmer array
// data.total = total count
```

### Calculate Billing
```typescript
import { BillingCalculator } from '@/services/billingService';

const billing = BillingCalculator.calculateBilling(
  100,    // power in kWh
  5,      // area in acres
  tool,   // tool object
  2000    // down payment
);
// Returns: { powerCost, areaCost, totalCost, remainingBalance, ... }
```

### Export Data
```typescript
import { ExportService } from '@/services/exportService';

ExportService.exportFarmersAsCSV(farmers);
ExportService.printInvoice(invoice, farmerName);
ExportService.downloadInvoiceAsHTML(invoice, farmerName);
```

### Send Message
```typescript
import { useSendMessage } from '@/hooks/useApi';

const { mutate: sendMessage } = useSendMessage();
sendMessage({ receiverId: 123, message: 'Hello!' });
```

### Real-Time Chat
```typescript
import { chatService } from '@/services/chatService';

// Connect
await chatService.connect(accessToken);

// Listen
chatService.on('message:new', (msg) => console.log(msg));

// Send
chatService.sendMessage(receiverId, text);

// Disconnect
chatService.disconnect();
```

---

## API Endpoint Categories

### Authentication
```
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
POST   /api/auth/verify-password
POST   /api/auth/change-password
```

### Farmers
```
GET    /api/farmers
GET    /api/farmers/:id
POST   /api/farmers
PUT    /api/farmers/:id
POST   /api/farmers/:id/blacklist
POST   /api/farmers/:id/unblacklist
GET    /api/farmers/:id/bookings
```

### Tools
```
GET    /api/tools
GET    /api/tools/:id
POST   /api/tools
PUT    /api/tools/:id
DELETE /api/tools/:id
GET    /api/tools/:id/bookings
```

### Bookings
```
GET    /api/bookings
GET    /api/bookings/:id
POST   /api/bookings
PUT    /api/bookings/:id
GET    /api/bookings/:id/power-consumption
GET    /api/bookings/:id/gps-data
```

### Payments & Invoices
```
GET    /api/invoices
GET    /api/invoices/:id
POST   /api/invoices/generate
POST   /api/payments/initiate
GET    /api/payments/:id/status
```

### Messages
```
GET    /api/messages
POST   /api/messages
PATCH  /api/messages/:id/read
```

### Admin Only
```
GET    /api/blacklist
GET    /api/users
GET    /api/audit-logs
POST   /api/export/farmers
POST   /api/export/tools
```

---

## Key Data Models

### Farmer
```typescript
{
  id: number;
  nationalId: string;
  phoneNumber: string;
  location?: string;
  status: 'active' | 'inactive' | 'blacklisted';
  registrationDate: Date;
}
```

### Tool
```typescript
{
  id: number;
  name: string;
  hourlyRate?: number;
  powerConsumptionRate: number;
  maintenanceStatus: 'good' | 'needs_maintenance' | 'under_maintenance';
}
```

### Booking
```typescript
{
  id: number;
  farmerId: number;
  toolId: number;
  startTime: Date;
  endTime?: Date;
  totalPowerConsumed?: number;
  areaCovered?: number;
  totalAmount?: number;
  paymentStatus: 'pending' | 'down_payment_done' | 'completed';
}
```

### BillingDetails
```typescript
{
  powerRate: number;
  areaRate: number;
  totalPowerConsumed: number;
  areaCovered: number;
  powerCost: number;
  areaCost: number;
  downPayment: number;
  totalCost: number;
  remainingBalance: number;
}
```

---

## Environment Variables

### Frontend (.env.local)
```
VITE_API_URL=http://localhost:3001/api
VITE_GOOGLE_MAPS_API_KEY=your_key
VITE_APP_NAME=KILIKAWI
```

### Backend (.env)
```
DATABASE_URL=postgresql://user:pass@localhost/kilikawi
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_secret
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
PORT=3001
```

---

## Component Props

### PowerConsumptionChart
```typescript
<PowerConsumptionChart
  data={Array<{timestamp, power}>}
  title="Power Consumption"
  height={300}
/>
```

### RealtimeBillingDisplay
```typescript
<RealtimeBillingDisplay
  billing={billingObject}
  isActive={boolean}
  title="Real-Time Billing"
/>
```

### MaintenanceAlert
```typescript
<MaintenanceAlert
  tool={toolObject}
  powerConsumptionData={Array<{timestamp, power}>}
  maintenanceThreshold={500}
/>
```

---

## State Management

### Get User
```typescript
const { user, isAuthenticated } = useAppStore();
```

### Set User
```typescript
const { setUser } = useAppStore();
setUser(userObject);
```

### Messages
```typescript
const { messages, unreadCount, addMessage } = useAppStore();
```

### Active Farmers
```typescript
const { activeFarmers, setActiveFarmers } = useAppStore();
```

---

## Useful Utilities

### Format Currency
```typescript
new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  minimumFractionDigits: 2
}).format(amount);
```

### Format Date
```typescript
new Date(timestamp).toLocaleDateString('en-KE')
new Date(timestamp).toLocaleTimeString('en-KE')
```

### Deep Copy Object
```typescript
const copy = structuredClone(object);
```

---

## Database Query Examples

### Create farmer
```sql
INSERT INTO farmers (national_id, phone_number, location, registration_date)
VALUES ('12345678', '254700000000', 'Nairobi', NOW());
```

### List active farmers
```sql
SELECT * FROM farmers WHERE status = 'active' ORDER BY registration_date DESC;
```

### Get booking with power data
```sql
SELECT b.*, SUM(pcl.power_consumed) as total_power
FROM bookings b
LEFT JOIN power_consumption_logs pcl ON b.id = pcl.booking_id
WHERE b.id = $1
GROUP BY b.id;
```

### Create invoice
```sql
INSERT INTO invoices (booking_id, farmer_id, invoice_number, amount, total_amount, status)
VALUES ($1, $2, $3, $4, $5, 'issued');
```

---

## Testing API Locally

```bash
# Test login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@kilikawi.com","password":"password"}'

# Test with token
curl -X GET http://localhost:3001/api/farmers \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Performance Tips

1. Use pagination on all list endpoints
2. Calculate billing on client-side when possible
3. Cache farmer/tool data with React Query
4. Use WebSocket for real-time updates
5. Debounce search and filter operations
6. Lazy load components with React.lazy()

---

## Debugging

### Check Network Requests
```typescript
// In browser devtools Network tab
// Look for API calls to http://localhost:3001
```

### Console Logs
```typescript
console.log('User:', useAppStore.getState().user);
console.log('Active farmers:', useAppStore.getState().activeFarmers);
```

### React Query Devtools
```typescript
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
<ReactQueryDevtools initialIsOpen={false} />
```

---

## Documentation Links

- **More Details**: See IMPLEMENTATION_GUIDE.md
- **Backend Setup**: See BACKEND_SETUP.md
- **Full Summary**: See IMPLEMENTATION_SUMMARY.md
- **Complete Guide**: See COMPLETE_SETUP.md

---

**Last Updated**: February 27, 2026
**Version**: 1.0

# KILIKAWI Green Farm Dashboard - Backend Setup Guide

This document outlines the backend infrastructure needed for the KILIKAWI Green Farm Dashboard.

## Database Architecture

### Primary Database: PostgreSQL
Stores all relational data including users, farmers, tools, bookings, invoices, audit logs, and messages.

**Setup:**
```bash
# Install PostgreSQL
# Create database
createdb kilikawi

# Run schema
psql kilikawi < database/schema.sql
```

### Time-Series Database: InfluxDB
Stores power consumption and GPS data for real-time tracking and analytics.

**Setup:**
```bash
# Install InfluxDB v2
# Create bucket for metering data
# Generate API token
```

### Cache Layer: Redis
Stores session data, real-time billing calculations, and temporary messages.

**Setup:**
```bash
# Install Redis
# Start Redis server
redis-server
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Key configurations:
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection URL
- `MPESA_*`: M-Pesa payment integration credentials
- `GOOGLE_MAPS_API_KEY`: For map features
- `JWT_SECRET`: Secure random string for JWT tokens
- `MASTER_ADMIN_PASSWORD`: Secure password for master admin access

## Backend Services Required

### 1. Authentication Service
- User login/logout with JWT tokens
- Password reset via email
- Role-based access control (master_admin, admin, farmer)
- Session management with Redis

### 2. Farmer Management Service
- CRUD operations for farmers
- Blacklist management
- Status tracking (active/inactive)

### 3. Tool Management Service
- CRUD operations for tools
- Maintenance status tracking
- Power consumption monitoring

### 4. Booking Service
- Create and manage bookings
- Real-time status updates
- Auto-invoice generation

### 5. Payment Service
- M-Pesa USSD integration
- Down payment processing
- Payment verification
- STK push notifications

### 6. Billing Service
- Real-time billing calculation
- Invoice generation
- Tax calculations
- Payment tracking

### 7. Chat Service
- WebSocket for real-time messaging
- Message persistence
- Read status tracking

### 8. GPS & Power Monitoring Service
- Real-time GPS data collection
- Power consumption logging
- Maintenance alerts
- Data visualization

### 9. Export Service
- CSV export for farmers, tools, bookings
- PDF invoice generation
- Report generation

### 10. Audit Service
- Log all user actions
- Track blacklisting events
- Monitor admin activities
- Master admin reporting

## API Endpoints Structure

```
/api/auth
  POST /login
  POST /logout
  POST /forgot-password
  POST /reset-password
  POST /verify-password
  POST /change-password

/api/farmers
  GET / (with pagination)
  GET /:id
  POST / (add new farmer)
  PUT /:id (update farmer)
  POST /:id/blacklist
  POST /:id/unblacklist
  GET /:id/bookings

/api/tools
  GET / (with pagination)
  GET /:id
  POST / (add tool)
  PUT /:id (update tool)
  DELETE /:id
  GET /:id/bookings
  GET /:id/power-consumption

/api/bookings
  GET / (with pagination and filters)
  GET /:id
  POST / (create booking)
  PUT /:id (update status)
  GET /:id/power-consumption
  POST /:id/power-consumption (log power)
  GET /:id/gps-data
  POST /:id/gps-data (log GPS)

/api/invoices
  GET / (with pagination)
  GET /:id
  POST /generate (from booking)
  GET /:id/download

/api/payments
  POST /initiate (M-Pesa)
  GET /:transactionId/status
  POST /callback (M-Pesa webhook)

/api/messages
  GET / (with pagination)
  POST / (send message)
  PATCH /:id/read

/api/blacklist
  GET / (list all blacklisted)

/api/users (master admin only)
  GET /
  POST /
  PUT /:id
  DELETE /:id

/api/audit-logs (master admin only)
  GET / (with filters)

/api/export
  GET /farmers (CSV)
  GET /tools (CSV)
  GET /bookings (CSV)
```

## Payment Integration: M-Pesa

### Setup Steps:
1. Register on Safaricom Developer Portal
2. Get Consumer Key and Consumer Secret
3. Set up USSD code for farmer access
4. Configure STK push callback URL
5. Add credentials to `.env`

### USSD Flow:
```
Farmer dials: *190*1*#
→ See available tools
→ Select tool and dates
→ Receive down payment prompt via STK push
→ Confirm payment
→ Booking confirmed
```

## WebSocket & Real-Time Updates

The dashboard uses Socket.io for:
- Real-time billing calculations
- Live power consumption updates
- GPS tracking updates
- Chat messages
- Maintenance alerts
- User online status

## Deployment Considerations

1. **Database Backup**: Implement automated PostgreSQL backups
2. **Data Retention**: Archive old GPS and power data to InfluxDB
3. **Load Balancing**: Use nginx or similar for multiple instances
4. **HTTPS**: Use SSL certificates in production
5. **Rate Limiting**: Implement on API endpoints
6. **Monitoring**: Set up logging and error tracking
7. **CDN**: Use for static assets

## Email Configuration

For password reset and invoice delivery:
- SMTP configuration in `.env`
- Email templates for reset links
- Invoice delivery automation

## Security Best Practices

1. Hash passwords using bcryptjs
2. Implement CSRF protection
3. Use HTTPS only in production
4. Implement rate limiting on login
5. Enable CORS properly
6. Validate all inputs server-side
7. Use environment variables for secrets
8. Implement request signing for M-Pesa webhooks

## Development Server

To run the backend locally, you'll need:
1. Node.js 18+
2. PostgreSQL 13+
3. Redis 6+
4. InfluxDB 2+

```bash
npm install
npm run dev
```

## Testing

Implement tests for:
- Authentication flows
- Billing calculations
- Payment processing
- Data export
- Message delivery
- Maintenance alerts

## Performance Optimization

1. Database indexing (already in schema)
2. Query optimization
3. Caching strategies
4. Pagination
5. Connection pooling
6. GZIP compression
7. CDN for static assets

## Support & Documentation

- API Documentation: Swagger/OpenAPI
- Postman Collection: Available in `/postman` directory
- Database Schema: See `database/schema.sql`
- Deployment Guide: See `DEPLOYMENT.md`

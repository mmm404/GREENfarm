// User Types
export interface User {
  id: number;
  email: string;
  fullName: string;
  phone?: string;
  role: 'master_admin' | 'admin' | 'farmer';
  isActive: boolean;
  createdAt: Date;
  lastLogin?: Date;
}

export interface AuthToken {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

// Farmer Types
export interface Farmer {
  id: string | number;
  userId?: number;
  name?: string;
  nationalId: string;
  phoneNumber: string;
  phone?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  isActive: boolean;
  isBlacklisted?: boolean;
  registrationDate?: string | Date;
  dateRegistered?: string;
  status: 'active' | 'inactive' | 'blacklisted';
  bookings?: Booking[];
  createdAt?: Date;
}

export interface BlacklistedFarmer {
  id: number;
  farmerId: number;
  farmer?: Farmer;
  blacklistedBy: number;
  reason?: string;
  blacklistedAt: Date;
  unblacklistedAt?: Date;
  isActive: boolean;
}

// Tool Types
export interface Tool {
  id: string | number;
  name: string;
  description?: string;
  type?: string;
  hourlyRate?: number;
  dailyRate?: number;
  powerConsumptionRate: number;
  location?: string;
  latitude?: number;
  longitude?: number;
  isActive: boolean;
  status?: 'available' | 'in-use' | 'maintenance';
  lastMaintenanceDate?: Date;
  maintenanceStatus: 'good' | 'needs_maintenance' | 'under_maintenance';
  totalBookings?: number;
  totalRevenue?: number;
  powerConsumptionHistory?: { date: string; rate: number; farmerId: string }[];
  needsMaintenance?: boolean;
  createdAt?: Date;
}

// Booking Types
export interface Booking {
  id: string | number;
  farmerId: string | number;
  farmer?: Farmer;
  toolId: string | number;
  tool?: Tool;
  toolName?: string;
  startTime?: Date;
  date?: string;
  endTime?: Date;
  endDate?: string;
  bookingStatus?: 'pending' | 'active' | 'completed' | 'cancelled';
  areaCovered?: number;
  totalPowerConsumed?: number;
  powerConsumed?: number;
  downPayment?: number;
  totalAmount?: number;
  totalCost?: number;
  paymentStatus?: 'pending' | 'down_payment_done' | 'completed';
  isPaid?: boolean;
  paymentMethod?: 'mpesa' | 'cash';
  mpesaTransactionId?: string;
  gpsData?: { lat: number; lng: number }[];
  createdAt?: Date;
  completedAt?: Date;
}

// Power Consumption Types
export interface PowerConsumptionLog {
  id: number;
  bookingId: number;
  toolId: number;
  powerConsumed: number;
  recordedAt: Date;
  createdAt: Date;
}

export interface PowerConsumptionStats {
  bookingId: number;
  averagePower: number;
  peakPower: number;
  totalConsumption: number;
  duration: number;
}

// GPS Types
export interface GPSData {
  id: number;
  bookingId: number;
  farmerId: number;
  latitude: number;
  longitude: number;
  accuracy?: number;
  recordedAt: Date;
}

// Invoice Types
export interface Invoice {
  id: number;
  bookingId: number;
  farmerId: number;
  invoiceNumber: string;
  amount: number;
  tax?: number;
  totalAmount: number;
  status: 'draft' | 'issued' | 'paid' | 'overdue';
  issuedDate?: Date;
  dueDate?: Date;
  paidDate?: Date;
  pdfPath?: string;
  createdAt: Date;
}

// Billing Calculation
export interface BillingDetails {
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

// Chat/Message Types
export interface ChatMessage {
  id: string | number;
  senderId?: number;
  receiverId?: number;
  farmerId?: string;
  farmerName?: string;
  message: string;
  isRead?: boolean;
  timestamp?: string | Date;
  createdAt?: Date;
}

// Audit Log Types
export interface AuditLog {
  id: number;
  userId: number;
  action: string;
  entityType?: string;
  entityId?: number;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  createdAt: Date;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface ForgotPasswordFormData {
  email: string;
}

export interface ResetPasswordFormData {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface AddFarmerFormData {
  nationalId: string;
  phoneNumber: string;
  location?: string;
  latitude?: number;
  longitude?: number;
}

export interface AddToolFormData {
  name: string;
  description?: string;
  hourlyRate: number;
  dailyRate?: number;
  powerConsumptionRate: number;
  location?: string;
}

// Dashboard User (kept for backward compatibility)
export interface DashboardUser {
  id: string;
  username: string;
  role: 'admin' | 'master-admin';
  lastLogin: string;
}

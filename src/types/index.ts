export interface Farmer {
  id: string;
  name: string;
  phone: string;
  nationalId: string;
  location: string;
  dateRegistered: string;
  isActive: boolean;
  isBlacklisted: boolean;
  bookings: Booking[];
}

export interface Booking {
  id: string;
  farmerId: string;
  toolId: string;
  toolName: string;
  date: string;
  endDate?: string;
  powerConsumed: number; // kWh
  areaCovered: number; // acres
  totalCost: number;
  isPaid: boolean;
  downPayment: number;
  gpsData: { lat: number; lng: number }[];
}

export interface Tool {
  id: string;
  name: string;
  type: string;
  status: 'available' | 'in-use' | 'maintenance';
  totalBookings: number;
  totalRevenue: number;
  powerConsumptionHistory: { date: string; rate: number; farmerId: string }[];
  needsMaintenance: boolean;
}

export interface Message {
  id: string;
  farmerId: string;
  farmerName: string;
  message: string;
  timestamp: string;
  isRead: boolean;
}

export interface DashboardUser {
  id: string;
  username: string;
  role: 'admin' | 'master-admin';
  lastLogin: string;
}

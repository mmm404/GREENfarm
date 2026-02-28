/**
 * Admin Management Types
 */

export interface Admin {
  id: string;
  username: string;
  password: string; // Hashed in real system
  isMasterAdmin: boolean;
  createdAt: string;
  suspendedUntil: string | null; // Null = not suspended, ISO date = suspension period
  lastLogin?: string;
  status: 'active' | 'suspended' | 'inactive';
}

export interface ActivityLog {
  id: string;
  adminId: string;
  adminUsername: string;
  action: string; // 'login', 'create_admin', 'delete_admin', 'change_password', 'export_data', etc.
  details?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
  resourceId?: string; // ID of resource being modified
  resourceType?: string; // Type of resource
  success: boolean;
}

export interface AdminSession {
  adminId: string;
  username: string;
  isMasterAdmin: boolean;
  loginTime: string;
  ipAddress?: string;
}

export interface ExportRequest {
  adminId: string;
  startDate: string;
  endDate: string;
  dataTypes: ExportDataType[];
  createdAt: string;
}

export type ExportDataType =
  | 'farmers'
  | 'tools'
  | 'bookings'
  | 'payments'
  | 'gps'
  | 'power'
  | 'admins'
  | 'activity_logs'
  | 'all';

export interface ExportedData {
  exportId: string;
  exportedBy: string;
  exportedByUsername: string;
  exportDate: string;
  dateRange: {
    start: string;
    end: string;
  };
  dataTypes: ExportDataType[];
  csvFiles: { [filename: string]: string }; // filename -> CSV content
  recordCounts: { [dataType: string]: number }; // Type -> record count
}

export interface SuspensionRequest {
  adminId: string;
  suspendUntil: string; // ISO date
  reason: string;
}

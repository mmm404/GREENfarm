/**
 * Admin Management Service
 * Handles admin CRUD, password management, activity logging
 */

import { Admin, ActivityLog, AdminSession, SuspensionRequest } from '@/types/admin';

// ============================================
// MOCK STORAGE (Replace with backend API)
// ============================================

// Master admin - hardcoded for security
const MASTER_ADMIN: Admin = {
  id: 'master-admin',
  username: 'master_admin',
  password: 'admin', // In production: hashed with bcrypt
  isMasterAdmin: true,
  createdAt: '2026-01-01',
  suspendedUntil: null,
  lastLogin: new Date().toISOString(),
  status: 'active',
};

// Mock storage (in real system, use database)
let admins: Admin[] = [MASTER_ADMIN];
let activityLogs: ActivityLog[] = [];
let currentSession: AdminSession | null = null;

// ============================================
// SESSION MANAGEMENT
// ============================================

export const loginAdmin = (username: string, password: string, ipAddress?: string): AdminSession | null => {
  const admin = admins.find((a) => a.username === username && a.password === password);

  if (!admin) {
    logActivity({
      adminId: 'unknown',
      adminUsername: username,
      action: 'login',
      success: false,
      details: 'Invalid credentials',
      ipAddress,
    });
    return null;
  }

  // Check if suspended
  if (admin.suspendedUntil) {
    const suspendUntil = new Date(admin.suspendedUntil);
    if (suspendUntil > new Date()) {
      logActivity({
        adminId: admin.id,
        adminUsername: admin.username,
        action: 'login',
        success: false,
        details: `Account suspended until ${admin.suspendedUntil}`,
        ipAddress,
      });
      return null;
    }
    // Unsuspend if period has passed
    admin.suspendedUntil = null;
    admin.status = 'active';
  }

  // Create session
  const session: AdminSession = {
    adminId: admin.id,
    username: admin.username,
    isMasterAdmin: admin.isMasterAdmin,
    loginTime: new Date().toISOString(),
    ipAddress,
  };

  currentSession = session;
  admin.lastLogin = session.loginTime;

  logActivity({
    adminId: admin.id,
    adminUsername: admin.username,
    action: 'login',
    success: true,
    ipAddress,
  });

  return session;
};

export const logoutAdmin = (adminId: string): void => {
  logActivity({
    adminId,
    adminUsername: getCurrentAdmin()?.username || 'unknown',
    action: 'logout',
    success: true,
  });

  currentSession = null;
};

export const getCurrentAdmin = (): Admin | null => {
  if (!currentSession) return null;
  return admins.find((a) => a.id === currentSession!.adminId) || null;
};

export const getCurrentSession = (): AdminSession | null => {
  return currentSession;
};

// ============================================
// ADMIN CRUD (Master Admin Only)
// ============================================

export const createAdmin = (
  username: string,
  isMasterAdmin: boolean = false,
  createdBy: string
): { admin: Admin; tempPassword: string } | null => {
  const currentAdmin = getCurrentAdmin();

  // Only master admin can create admins
  if (!currentAdmin?.isMasterAdmin) {
    logActivity({
      adminId: currentAdmin?.id || 'unauthorized',
      adminUsername: currentAdmin?.username || 'unknown',
      action: 'create_admin',
      success: false,
      details: 'Unauthorized: Only master admin can create admins',
    });
    return null;
  }

  // Check if username exists
  if (admins.some((a) => a.username === username)) {
    logActivity({
      adminId: currentAdmin.id,
      adminUsername: currentAdmin.username,
      action: 'create_admin',
      success: false,
      details: `Username '${username}' already exists`,
    });
    return null;
  }

  // Generate temp password (in production: use secure random)
  const tempPassword = 'admin';

  const newAdmin: Admin = {
    id: `admin-${Date.now()}`,
    username,
    password: tempPassword,
    isMasterAdmin,
    createdAt: new Date().toISOString(),
    suspendedUntil: null,
    status: 'active',
  };

  admins.push(newAdmin);

  logActivity({
    adminId: currentAdmin.id,
    adminUsername: currentAdmin.username,
    action: 'create_admin',
    success: true,
    details: `Created new admin: ${username} (${isMasterAdmin ? 'Master' : 'Regular'})`,
    resourceId: newAdmin.id,
    resourceType: 'admin',
  });

  return { admin: newAdmin, tempPassword };
};

export const deleteAdmin = (adminId: string): boolean => {
  const currentAdmin = getCurrentAdmin();

  // Only master admin can delete admins
  if (!currentAdmin?.isMasterAdmin) {
    logActivity({
      adminId: currentAdmin?.id || 'unauthorized',
      adminUsername: currentAdmin?.username || 'unknown',
      action: 'delete_admin',
      success: false,
      details: 'Unauthorized: Only master admin can delete admins',
    });
    return false;
  }

  // Cannot delete master admin
  const targetAdmin = admins.find((a) => a.id === adminId);
  if (targetAdmin?.isMasterAdmin) {
    logActivity({
      adminId: currentAdmin.id,
      adminUsername: currentAdmin.username,
      action: 'delete_admin',
      success: false,
      details: 'Cannot delete master admin',
      resourceId: adminId,
      resourceType: 'admin',
    });
    return false;
  }

  const index = admins.findIndex((a) => a.id === adminId);
  if (index === -1) {
    return false;
  }

  const deleted = admins[index];
  admins.splice(index, 1);

  logActivity({
    adminId: currentAdmin.id,
    adminUsername: currentAdmin.username,
    action: 'delete_admin',
    success: true,
    details: `Deleted admin: ${deleted.username}`,
    resourceId: adminId,
    resourceType: 'admin',
  });

  return true;
};

export const suspendAdmin = (request: SuspensionRequest): boolean => {
  const currentAdmin = getCurrentAdmin();

  // Only master admin can suspend
  if (!currentAdmin?.isMasterAdmin) {
    logActivity({
      adminId: currentAdmin?.id || 'unauthorized',
      adminUsername: currentAdmin?.username || 'unknown',
      action: 'suspend_admin',
      success: false,
      details: 'Unauthorized: Only master admin can suspend admins',
    });
    return false;
  }

  const targetAdmin = admins.find((a) => a.id === request.adminId);
  if (!targetAdmin) {
    return false;
  }

  // Cannot suspend self
  if (targetAdmin.id === currentAdmin.id) {
    logActivity({
      adminId: currentAdmin.id,
      adminUsername: currentAdmin.username,
      action: 'suspend_admin',
      success: false,
      details: 'Cannot suspend your own account',
    });
    return false;
  }

  targetAdmin.suspendedUntil = request.suspendUntil;
  targetAdmin.status = 'suspended';

  logActivity({
    adminId: currentAdmin.id,
    adminUsername: currentAdmin.username,
    action: 'suspend_admin',
    success: true,
    details: `Suspended admin: ${targetAdmin.username} until ${request.suspendUntil}. Reason: ${request.reason}`,
    resourceId: request.adminId,
    resourceType: 'admin',
  });

  return true;
};

export const unsuspendAdmin = (adminId: string): boolean => {
  const currentAdmin = getCurrentAdmin();

  if (!currentAdmin?.isMasterAdmin) {
    return false;
  }

  const targetAdmin = admins.find((a) => a.id === adminId);
  if (!targetAdmin) {
    return false;
  }

  targetAdmin.suspendedUntil = null;
  targetAdmin.status = 'active';

  logActivity({
    adminId: currentAdmin.id,
    adminUsername: currentAdmin.username,
    action: 'unsuspend_admin',
    success: true,
    details: `Unsuspended admin: ${targetAdmin.username}`,
    resourceId: adminId,
    resourceType: 'admin',
  });

  return true;
};

export const getAdminList = (): Admin[] => {
  const currentAdmin = getCurrentAdmin();

  // Only master admin can view admin list
  if (!currentAdmin?.isMasterAdmin) {
    return [];
  }

  return admins;
};

// ============================================
// PASSWORD MANAGEMENT
// ============================================

export const changeAdminPassword = (
  adminId: string,
  currentPassword: string,
  newPassword: string
): boolean => {
  const currentAdmin = getCurrentAdmin();

  if (!currentAdmin) {
    return false;
  }

  // Master admin can change any admin password
  // Regular admin can only change their own
  if (!currentAdmin.isMasterAdmin && currentAdmin.id !== adminId) {
    logActivity({
      adminId: currentAdmin.id,
      adminUsername: currentAdmin.username,
      action: 'change_password',
      success: false,
      details: 'Unauthorized: Can only change own password',
    });
    return false;
  }

  const targetAdmin = admins.find((a) => a.id === adminId);
  if (!targetAdmin) {
    return false;
  }

  // If not master admin, verify current password
  if (!currentAdmin.isMasterAdmin && targetAdmin.password !== currentPassword) {
    logActivity({
      adminId: currentAdmin.id,
      adminUsername: currentAdmin.username,
      action: 'change_password',
      success: false,
      details: 'Incorrect current password',
    });
    return false;
  }

  targetAdmin.password = newPassword;

  logActivity({
    adminId: currentAdmin.id,
    adminUsername: currentAdmin.username,
    action: 'change_password',
    success: true,
    details: `Changed password for: ${targetAdmin.username}`,
    resourceId: adminId,
    resourceType: 'admin',
  });

  return true;
};

// ============================================
// ACTIVITY LOGGING
// ============================================

export const logActivity = (log: Omit<ActivityLog, 'id' | 'timestamp'>): void => {
  const activity: ActivityLog = {
    ...log,
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };

  activityLogs.push(activity);

  // Keep only last 10000 logs in memory (in prod: use DB)
  if (activityLogs.length > 10000) {
    activityLogs = activityLogs.slice(-10000);
  }
};

export const getActivityLogs = (
  startDate?: string,
  endDate?: string,
  adminId?: string
): ActivityLog[] => {
  const currentAdmin = getCurrentAdmin();

  // Only master admin can view logs
  if (!currentAdmin?.isMasterAdmin) {
    return [];
  }

  let filtered = activityLogs;

  if (startDate) {
    const start = new Date(startDate);
    filtered = filtered.filter((log) => new Date(log.timestamp) >= start);
  }

  if (endDate) {
    const end = new Date(endDate);
    filtered = filtered.filter((log) => new Date(log.timestamp) <= end);
  }

  if (adminId) {
    filtered = filtered.filter((log) => log.adminId === adminId);
  }

  return filtered;
};

export const getAdminActivityStats = (): { [key: string]: number } => {
  const currentAdmin = getCurrentAdmin();

  if (!currentAdmin?.isMasterAdmin) {
    return {};
  }

  const stats: { [key: string]: number } = {};

  activityLogs.forEach((log) => {
    const key = `${log.adminUsername}_${log.action}`;
    stats[key] = (stats[key] || 0) + 1;
  });

  return stats;
};

// ============================================
// DATA EXPORT
// ============================================

export const logDataExport = (dataTypes: string[], dateRange: { start: string; end: string }): void => {
  const currentAdmin = getCurrentAdmin();

  if (!currentAdmin?.isMasterAdmin) {
    return;
  }

  logActivity({
    adminId: currentAdmin.id,
    adminUsername: currentAdmin.username,
    action: 'export_data',
    success: true,
    details: `Exported: ${dataTypes.join(', ')}, Date range: ${dateRange.start} to ${dateRange.end}`,
  });
};

// ============================================
// EXPORT FOR TESTING
// ============================================

export default {
  loginAdmin,
  logoutAdmin,
  getCurrentAdmin,
  getCurrentSession,
  createAdmin,
  deleteAdmin,
  suspendAdmin,
  unsuspendAdmin,
  getAdminList,
  changeAdminPassword,
  logActivity,
  getActivityLogs,
  getAdminActivityStats,
  logDataExport,
};

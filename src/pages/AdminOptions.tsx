import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle, ChevronDown, Download, Lock, Plus, Trash2, User, CheckCircle2, XCircle } from 'lucide-react';

import {
  createAdmin,
  deleteAdmin,
  suspendAdmin,
  getAdminList,
  changeAdminPassword,
  getActivityLogs,
  getCurrentAdmin,
} from '@/services/adminService';
import { ExportService } from '@/services/exportService';
import { ExportedData } from '@/types/admin';

const AdminPanel: React.FC = () => {
  const currentAdmin = getCurrentAdmin();
  const [activeTab, setActiveTab] = useState('admins');

  // Admin management state
  const [admins, setAdmins] = useState(() => getAdminList());
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newIsMaster, setNewIsMaster] = useState(false);
  const [creationMessage, setCreationMessage] = useState('');

  // Password change state
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');

  // Suspension state
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [suspendAdminId, setSuspendAdminId] = useState('');
  const [suspendUntil, setSuspendUntil] = useState('');
  const [suspendReason, setSuspendReason] = useState('');
  const [suspensionMessage, setSuspensionMessage] = useState('');

  // Export state
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportStartDate, setExportStartDate] = useState('');
  const [exportEndDate, setExportEndDate] = useState('');
  const [selectedExportTypes, setSelectedExportTypes] = useState<string[]>(['all']);
  const [exportStatus, setExportStatus] = useState('');
  const [exportedData, setExportedData] = useState<ExportedData | null>(null);

  // Activity logs state
  const [activityLogs, setActivityLogs] = useState(() => getActivityLogs());
  const [logsFilter, setLogsFilter] = useState('');

  // Check if master admin
  if (!currentAdmin?.isMasterAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-green-100 p-4">
        <Card className="max-w-md mx-auto mt-8 border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-600 flex items-center gap-2">
              <AlertTriangle size={20} /> Access Denied
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-700">
              This admin panel is only accessible to the master administrator. Your account does not have the required permissions.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Handle create admin
  const handleCreateAdmin = () => {
    if (!newUsername.trim()) {
      setCreationMessage('Username is required');
      return;
    }

    const result = createAdmin(newUsername, newIsMaster, currentAdmin.id);
    if (result) {
      setCreationMessage(`Admin created successfully.`);
      setNewUsername('');
      setNewIsMaster(false);
      setAdmins(getAdminList());
    } else {
      setCreationMessage('Failed to create admin. Username may already exist.');
    }
  };

  // Handle delete admin
  const handleDeleteAdmin = (adminId: string) => {
    if (confirm('Are you sure? This action cannot be undone.')) {
      if (deleteAdmin(adminId)) {
        setAdmins(getAdminList());
      }
    }
  };

  // Handle suspend admin
  const handleSuspendAdmin = () => {
    if (!suspendAdminId || !suspendUntil || !suspendReason.trim()) {
      setSuspensionMessage('All fields are required');
      return;
    }

    if (suspendAdmin({ adminId: suspendAdminId, suspendUntil, reason: suspendReason })) {
      setSuspensionMessage('Admin suspended successfully');
      setSuspendAdminId('');
      setSuspendUntil('');
      setSuspendReason('');
      setAdmins(getAdminList());
      setTimeout(() => setShowSuspendDialog(false), 1500);
    } else {
      setSuspensionMessage('Failed to suspend admin');
    }
  };

  // Handle password change
  const handleChangePassword = () => {
    if (!selectedAdminId || !newPassword.trim()) {
      setPasswordMessage('All fields are required');
      return;
    }

    // If regular admin, need current password
    if (!currentAdmin.isMasterAdmin && !currentPassword.trim()) {
      setPasswordMessage('Current password is required');
      return;
    }

    if (changeAdminPassword(selectedAdminId, currentPassword, newPassword)) {
      setPasswordMessage('Password changed successfully');
      setSelectedAdminId('');
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => setShowPasswordDialog(false), 1500);
    } else {
      setPasswordMessage('Failed to change password');
    }
  };

  // Handle export data
  const handleExportData = () => {
    setExportStatus('Generating export...');

    const exported = ExportService.exportAllSystemData(exportStartDate || undefined, exportEndDate || undefined);

    if (exported) {
      setExportedData(exported);
      setExportStatus('Export ready. Click Download to proceed.');
    } else {
      setExportStatus('Export failed');
    }
  };

  // Download exported data
  const handleDownloadExport = () => {
    if (exportedData) {
      ExportService.downloadAllExports(exportedData);
      setExportStatus('Downloads started');
    }
  };

  const filteredLogs = activityLogs.filter(
    (log) =>
      log.adminUsername.includes(logsFilter) ||
      log.action.includes(logsFilter) ||
      log.details?.toLowerCase().includes(logsFilter.toLowerCase())
  );

  const suspendedAdmins = admins.filter((a) => a.suspendedUntil && new Date(a.suspendedUntil) > new Date());

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-green-100 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-green-700 mb-2">Admin Control Panel</h1>
          <p className="text-gray-600">
            Master admin: <span className="font-semibold">{currentAdmin.username}</span>
          </p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="admins">Admin Accounts</TabsTrigger>
            <TabsTrigger value="activity">Activity Logs</TabsTrigger>
            <TabsTrigger value="password">Security</TabsTrigger>
            <TabsTrigger value="export">Export Data</TabsTrigger>
          </TabsList>

          {/* Admin Accounts Tab */}
          <TabsContent value="admins">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Admin Accounts</CardTitle>
                    <CardDescription>Create, manage, and secure admin accounts</CardDescription>
                  </div>
                  <Button onClick={() => setShowCreateDialog(true)} className="bg-green-600 hover:bg-green-700">
                    <Plus size={16} className="mr-2" /> New Admin
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* Suspended admins alert */}
                {suspendedAdmins.length > 0 && (
                  <Alert className="mb-4 border-yellow-200 bg-yellow-50">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <AlertDescription className="text-yellow-800">
                      {suspendedAdmins.length} admin(s) currently suspended. Consider unsuspending if suspension period has expired.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Admins table */}
                <ScrollArea className="w-full">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-green-50">
                        <TableHead>Username</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Login</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {admins.map((admin) => (
                        <TableRow key={admin.id}>
                          <TableCell className="font-medium">{admin.username}</TableCell>
                          <TableCell>
                            <Badge variant={admin.isMasterAdmin ? 'default' : 'secondary'}>
                              {admin.isMasterAdmin ? 'Master Admin' : 'Regular Admin'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={admin.status === 'active' ? 'default' : 'destructive'}
                              className={admin.status === 'active' ? 'bg-green-600' : 'bg-red-600'}
                            >
                              {admin.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-gray-600">
                            {admin.lastLogin ? new Date(admin.lastLogin).toLocaleDateString() : 'Never'}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedAdminId(admin.id);
                                  setShowPasswordDialog(true);
                                }}
                                disabled={admin.isMasterAdmin}
                              >
                                <Lock size={14} />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSuspendAdminId(admin.id);
                                  setShowSuspendDialog(true);
                                }}
                                disabled={admin.isMasterAdmin}
                              >
                                <ChevronDown size={14} />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteAdmin(admin.id)}
                                disabled={admin.isMasterAdmin}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Activity Logs Tab */}
          <TabsContent value="activity">
            <Card>
              <CardHeader>
                <CardTitle>Activity Logs</CardTitle>
                <CardDescription>Monitor all admin actions and logins</CardDescription>
              </CardHeader>
              <CardContent>
                <Input
                  placeholder="Search logs by admin, action, or details..."
                  value={logsFilter}
                  onChange={(e) => setLogsFilter(e.target.value)}
                  className="mb-4"
                />

                <ScrollArea className="w-full">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-green-50">
                        <TableHead>Admin</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Details</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredLogs.length > 0 ? (
                        filteredLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="font-medium">{log.adminUsername}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{log.action.replace(/_/g, ' ').toUpperCase()}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={log.success ? 'default' : 'destructive'} className={log.success ? 'bg-green-600' : ''}>
                                {log.success ? 'Success' : 'Failed'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-gray-600">
                              {new Date(log.timestamp).toLocaleString()}
                            </TableCell>
                            <TableCell className="text-sm text-gray-600 max-w-xs truncate">{log.details}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                            No activity logs found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Password/Security Tab */}
          <TabsContent value="password">
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>Change admin passwords and manage account security</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={() => setShowPasswordDialog(true)} className="bg-green-600 hover:bg-green-700">
                  <Lock size={16} className="mr-2" /> Change Password
                </Button>

                <Alert className="bg-blue-50 border-blue-200">
                  <AlertDescription className="text-blue-800">
                    <p className="font-semibold mb-2">Password Policy</p>
                    <ul className="text-sm space-y-1">
                      <li>• Master admin can change any admin's password</li>
                      <li>• Regular admins can only change their own password</li>
                      <li>• All password changes are logged</li>
                    </ul>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Export Data Tab */}
          <TabsContent value="export">
            <Card>
              <CardHeader>
                <CardTitle>Export System Data</CardTitle>
                <CardDescription>Download all system data as CSV files</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                    <Input type="date" value={exportStartDate} onChange={(e) => setExportStartDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                    <Input type="date" value={exportEndDate} onChange={(e) => setExportEndDate(e.target.value)} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Data Types to Export</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {['farmers', 'tools', 'bookings', 'payments', 'gps', 'power', 'admins', 'activity_logs', 'all'].map((type) => (
                      <label key={type} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedExportTypes.includes(type)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedExportTypes([...selectedExportTypes, type]);
                            } else {
                              setSelectedExportTypes(selectedExportTypes.filter((t) => t !== type));
                            }
                          }}
                          className="rounded"
                        />
                        <span className="text-sm text-gray-700 capitalize">{type.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleExportData} className="bg-green-600 hover:bg-green-700">
                    <Download size={16} className="mr-2" /> Generate Export
                  </Button>
                  {exportedData && (
                    <Button onClick={handleDownloadExport} variant="secondary">
                      <Download size={16} className="mr-2" /> Download Files
                    </Button>
                  )}
                </div>

                {exportStatus && (
              <Alert className={exportStatus.includes('ready') || exportStatus.includes('started') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                <AlertDescription className={exportStatus.includes('ready') || exportStatus.includes('started') ? 'text-green-800' : 'text-red-800'}>
                      {exportStatus}
                    </AlertDescription>
                  </Alert>
                )}

                {exportedData && (
                  <Card className="bg-green-50 border-green-200">
                    <CardHeader>
                      <CardTitle className="text-green-700">Export Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        <p>
                          <span className="font-semibold">Export Date:</span> {new Date(exportedData.exportDate).toLocaleString()}
                        </p>
                        <p>
                          <span className="font-semibold">Date Range:</span> {exportedData.dateRange.start || 'All'} to{' '}
                          {exportedData.dateRange.end || 'All'}
                        </p>
                        <p className="font-semibold">Records Count:</p>
                        <ul className="list-disc pl-6">
                          {Object.entries(exportedData.recordCounts).map(([type, count]) => (
                            <li key={type}>
                              {type.replace('_', ' ')}: {count} records
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Admin Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Admin Account</DialogTitle>
            <DialogDescription>Add a new admin to the system.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Username</label>
              <Input placeholder="e.g., john_admin" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} />
            </div>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newIsMaster}
                onChange={(e) => setNewIsMaster(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm text-gray-700">Make this a Master Admin</span>
            </label>
            {creationMessage && (
              <Alert className={creationMessage.includes('successfully') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                <AlertDescription className={creationMessage.includes('successfully') ? 'text-green-800' : 'text-red-800'}>
                  {creationMessage}
                </AlertDescription>
              </Alert>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateAdmin} className="bg-green-600 hover:bg-green-700">
                Create Admin
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Admin Password</DialogTitle>
            <DialogDescription>Update password for an admin account</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Select Admin</label>
              <select
                value={selectedAdminId}
                onChange={(e) => setSelectedAdminId(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option value="">Choose admin...</option>
                {admins
                  .filter((a) => !a.isMasterAdmin)
                  .map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.username}
                    </option>
                  ))}
              </select>
            </div>
            {!currentAdmin.isMasterAdmin && (
              <div>
                <label className="block text-sm font-medium mb-2">Current Password</label>
                <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-2">New Password</label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            {passwordMessage && (
              <Alert className={passwordMessage.includes('successfully') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                <AlertDescription className={passwordMessage.includes('successfully') ? 'text-green-800' : 'text-red-800'}>
                  {passwordMessage}
                </AlertDescription>
              </Alert>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowPasswordDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleChangePassword} className="bg-green-600 hover:bg-green-700">
                Update Password
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Suspend Admin Dialog */}
      <Dialog open={showSuspendDialog} onOpenChange={setShowSuspendDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspend Admin Account</DialogTitle>
            <DialogDescription>Temporarily suspend an admin account until a specified date</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Select Admin</label>
              <select value={suspendAdminId} onChange={(e) => setSuspendAdminId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
                <option value="">Choose admin...</option>
                {admins
                  .filter((a) => !a.isMasterAdmin)
                  .map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.username}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Suspend Until</label>
              <Input type="date" value={suspendUntil} onChange={(e) => setSuspendUntil(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Reason</label>
              <Input
                placeholder="e.g., Policy violation, security concern..."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
              />
            </div>
            {suspensionMessage && (
              <Alert className={suspensionMessage.includes('successfully') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                <AlertDescription className={suspensionMessage.includes('successfully') ? 'text-green-800' : 'text-red-800'}>                  {suspensionMessage}
                </AlertDescription>
              </Alert>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowSuspendDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSuspendAdmin} className="bg-yellow-600 hover:bg-yellow-700">
                Suspend Account
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;

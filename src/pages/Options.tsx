import { useState } from 'react';
import { Shield, UserX, Lock, User, Eye, EyeOff, LogIn, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { mockFarmers } from '@/data/mockData';
import { loginAdmin, getCurrentSession } from '@/services/adminService';
import { Farmer } from '@/types';

const Options = () => {
  const navigate = useNavigate();
  const [farmers, setFarmers] = useState<Farmer[]>(mockFarmers);
  const [masterPassword, setMasterPassword] = useState('');
  const [masterUnlocked, setMasterUnlocked] = useState(false);
  const [showMasterPw, setShowMasterPw] = useState(false);
  const { toast } = useToast();

  // Admin login state
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminLoginMessage, setAdminLoginMessage] = useState('');
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(!!getCurrentSession());

  const blacklisted = farmers.filter((f) => f.isBlacklisted);

  const currentUser = JSON.parse(localStorage.getItem('kilikawi_user') || '{"username":"admin","role":"admin"}');
  const currentAdminSession = getCurrentSession();

  const handleUnblacklist = (farmerId: string) => {
    setFarmers((prev) =>
      prev.map((f) => (f.id === farmerId ? { ...f, isBlacklisted: false } : f))
    );
    toast({ title: 'Unblacklisted', description: 'Farmer has been restored.' });
  };

  const handleMasterLogin = () => {
    if (masterPassword === 'master123') {
      setMasterUnlocked(true);
      toast({ title: 'Access granted', description: 'Master admin panel unlocked.' });
    } else {
      toast({ title: 'Access denied', description: 'Incorrect master password.', variant: 'destructive' });
    }
  };

  const handleAdminLogin = () => {
    if (!adminUsername.trim() || !adminPassword.trim()) {
      setAdminLoginMessage('Username and password are required');
      return;
    }

    setAdminLoginLoading(true);
    setAdminLoginMessage('');

    // Simulate login delay
    setTimeout(() => {
      const session = loginAdmin(adminUsername, adminPassword);

      if (session) {
        setAdminLoginMessage('Login successful. Redirecting to admin panel...');
        setIsAdminLoggedIn(true);
        setAdminUsername('');
        setAdminPassword('');

        // Redirect to admin panel after 1.5 seconds
        setTimeout(() => {
          navigate('/admin');
        }, 1500);
      } else {
        setAdminLoginMessage('Invalid username or password');
      }
      setAdminLoginLoading(false);
    }, 500);
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem('admin_session');
    toast({ title: 'Logged out', description: 'Admin session ended.' });
  };

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Options</h1>
        <p className="text-sm text-muted-foreground">Settings, blacklist & user management</p>
      </div>

      <Tabs defaultValue="blacklist" className="space-y-4">
        <TabsList>
          <TabsTrigger value="blacklist">Blacklist</TabsTrigger>
          <TabsTrigger value="manage">Manage Users</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>

        {/* Blacklist */}
        <TabsContent value="blacklist">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserX className="h-4 w-4 text-destructive" />
                Blacklisted Farmers
              </CardTitle>
            </CardHeader>
            <CardContent>
              {blacklisted.length === 0 ? (
                <p className="text-sm text-muted-foreground">No blacklisted farmers.</p>
              ) : (
                <div className="space-y-3">
                  {blacklisted.map((farmer) => (
                    <div key={farmer.id} className="flex items-center justify-between rounded-lg border border-border p-4">
                      <div>
                        <p className="font-medium text-foreground">{farmer.name}</p>
                        <p className="text-sm text-muted-foreground">{farmer.phone} · {farmer.location}</p>
                        <p className="text-xs text-muted-foreground">ID: {farmer.nationalId}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleUnblacklist(String(farmer.id))}>
                        Unblacklist
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Manage Users */}
        <TabsContent value="manage">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Shield className="h-4 w-4 text-primary" />
                User Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!masterUnlocked ? (
                <div className="max-w-sm space-y-4">
                  <p className="text-sm text-muted-foreground">Enter master password to access user management.</p>
                  <div className="space-y-2">
                    <Label>Master Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type={showMasterPw ? 'text' : 'password'}
                        value={masterPassword}
                        onChange={(e) => setMasterPassword(e.target.value)}
                        placeholder="Enter master password"
                        className="pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowMasterPw(!showMasterPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      >
                        {showMasterPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button onClick={handleMasterLogin} className="gradient-green text-primary-foreground">Unlock</Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Master admin panel. You can add, remove users and monitor activity.
                  </p>
                  <div className="rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-foreground">admin</p>
                        <p className="text-xs text-muted-foreground">Role: Admin · Last login: Today</p>
                      </div>
                      <Badge>Active</Badge>
                    </div>
                  </div>
                  {/* embed admin access/login into manage users */}
                  <div className="mt-6">
                    {isAdminLoggedIn && currentAdminSession ? (
                      <div className="space-y-4">
                        <Alert className="border-green-200 bg-green-50">
                          <AlertDescription className="text-green-800">
                            Logged in as <span className="font-semibold">{currentAdminSession.username}</span>
                            {currentAdminSession.isMasterAdmin && ' (Master Admin)'}
                          </AlertDescription>
                        </Alert>

                        <div className="space-y-3">
                          <p className="text-sm text-muted-foreground">Access the full admin control panel with:</p>
                          <ul className="text-sm space-y-2">
                            <li className="flex items-center gap-2">
                              <CheckCircle2 size={16} className="text-green-600" /> Admin account management
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle2 size={16} className="text-green-600" /> Complete activity logs
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle2 size={16} className="text-green-600" /> System-wide data export (CSV)
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle2 size={16} className="text-green-600" /> Password management
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle2 size={16} className="text-green-600" /> Admin suspension control
                            </li>
                          </ul>
                        </div>

                        <div className="flex gap-2">
                          <Button onClick={() => navigate('/admin')} className="gradient-green text-primary-foreground">
                            Go to Admin Panel
                          </Button>
                          <Button onClick={handleAdminLogout} variant="outline">
                            Logout
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-sm space-y-4">
                        <p className="text-sm text-muted-foreground">
                          Log in with your admin credentials to access the control panel.
                        </p>

                        <div className="space-y-3">
                          <div>
                            <Label htmlFor="admin-username">Username</Label>
                            <Input
                              id="admin-username"
                              placeholder="e.g., master_admin"
                              value={adminUsername}
                              onChange={(e) => setAdminUsername(e.target.value)}
                              onKeyPress={(e) => e.key === 'Enter' && handleAdminLogin()}
                              disabled={adminLoginLoading}
                            />
                          </div>

                          <div>
                            <Label htmlFor="admin-password">Password</Label>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                              <Input
                                id="admin-password"
                                type={showAdminPassword ? 'text' : 'password'}
                                placeholder="Enter password"
                                value={adminPassword}
                                onChange={(e) => setAdminPassword(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleAdminLogin()}
                                className="pl-10 pr-10"
                                disabled={adminLoginLoading}
                              />
                              <button
                                type="button"
                                onClick={() => setShowAdminPassword(!showAdminPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                disabled={adminLoginLoading}
                              >
                                {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                          </div>
                        </div>

                        {adminLoginMessage && (
                          <Alert className={adminLoginMessage.includes('successful') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
                            <AlertCircle className={adminLoginMessage.includes('successful') ? 'h-4 w-4 text-green-600' : 'h-4 w-4 text-red-600'} />
                            <AlertDescription className={adminLoginMessage.includes('successful') ? 'text-green-800' : 'text-red-800'}>
                              {adminLoginMessage}
                            </AlertDescription>
                          </Alert>
                        )}

                        <Button
                          onClick={handleAdminLogin}
                          disabled={adminLoginLoading}
                          className="w-full gradient-green text-primary-foreground"
                        >
                          {adminLoginLoading ? 'Logging in...' : 'Login'}
                        </Button>

                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>



        {/* Account */}
        <TabsContent value="account">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-primary" />
                Account Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Username</p>
                  <p className="font-medium text-foreground">{currentUser.username}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Role</p>
                  <p className="font-medium text-foreground capitalize">{currentUser.role}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Login</p>
                  <p className="font-medium text-foreground">
                    {currentUser.lastLogin ? new Date(currentUser.lastLogin).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};

export default Options;

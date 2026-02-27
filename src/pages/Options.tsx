import { useState } from 'react';
import { Shield, UserX, Lock, User, Eye, EyeOff } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { mockFarmers } from '@/data/mockData';
import { Farmer } from '@/types';

const Options = () => {
  const [farmers, setFarmers] = useState<Farmer[]>(mockFarmers);
  const [masterPassword, setMasterPassword] = useState('');
  const [masterUnlocked, setMasterUnlocked] = useState(false);
  const [showMasterPw, setShowMasterPw] = useState(false);
  const { toast } = useToast();

  const blacklisted = farmers.filter((f) => f.isBlacklisted);

  const currentUser = JSON.parse(localStorage.getItem('kilikawi_user') || '{"username":"admin","role":"admin"}');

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
                      <Button size="sm" variant="outline" onClick={() => handleUnblacklist(farmer.id)}>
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
                  <p className="text-xs text-muted-foreground italic">
                    Full user management will be available with backend integration.
                  </p>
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

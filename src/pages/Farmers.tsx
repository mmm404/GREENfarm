import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, MoreVertical, Search, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { Farmer } from '@/types';
import { mockFarmers } from '@/data/mockData';

const Farmers = () => {
  const [farmers, setFarmers] = useState<Farmer[]>(mockFarmers);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [blacklistOpen, setBlacklistOpen] = useState(false);
  const [blacklistTarget, setBlacklistTarget] = useState<Farmer | null>(null);
  const [blacklistId, setBlacklistId] = useState('');
  const [newFarmer, setNewFarmer] = useState({ name: '', phone: '', nationalId: '', location: '' });
  const navigate = useNavigate();
  const { toast } = useToast();

  const filtered = farmers.filter(
    (f) =>
      !f.isBlacklisted &&
      (f.name.toLowerCase().includes(search.toLowerCase()) ||
        f.location.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAddFarmer = () => {
    if (!newFarmer.name || !newFarmer.phone || !newFarmer.nationalId) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    const farmer: Farmer = {
      id: Date.now().toString(),
      ...newFarmer,
      dateRegistered: new Date().toISOString().split('T')[0],
      isActive: false,
      isBlacklisted: false,
      bookings: [],
    };
    setFarmers((prev) => [farmer, ...prev]);
    setNewFarmer({ name: '', phone: '', nationalId: '', location: '' });
    setAddOpen(false);
    toast({ title: 'Farmer added', description: `${farmer.name} has been registered.` });
  };

  const handleBlacklist = () => {
    if (!blacklistTarget) return;
    if (blacklistId !== blacklistTarget.nationalId) {
      toast({ title: 'ID mismatch', description: 'National ID does not match.', variant: 'destructive' });
      return;
    }
    setFarmers((prev) =>
      prev.map((f) => (f.id === blacklistTarget.id ? { ...f, isBlacklisted: true } : f))
    );
    setBlacklistOpen(false);
    setBlacklistId('');
    setBlacklistTarget(null);
    toast({ title: 'Farmer blacklisted', description: `${blacklistTarget.name} has been blacklisted.` });
  };

  const handlePrint = () => {
    const csv = ['Name,Phone,National ID,Location,Date Registered,Status']
      .concat(
        filtered.map(
          (f) =>
            `${f.name},${f.phone},${f.nationalId},${f.location},${f.dateRegistered},${f.isActive ? 'Active' : 'Inactive'}`
        )
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kilikawi_farmers.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Exported', description: 'Farmer list saved as CSV.' });
  };

  return (
    <DashboardLayout>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Farmers</h1>
          <p className="text-sm text-muted-foreground">Manage registered farmers</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gradient-green text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" />
                Add Farmer
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Register New Farmer</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input value={newFarmer.name} onChange={(e) => setNewFarmer((p) => ({ ...p, name: e.target.value }))} placeholder="Enter full name" />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number *</Label>
                  <Input value={newFarmer.phone} onChange={(e) => setNewFarmer((p) => ({ ...p, phone: e.target.value }))} placeholder="+254..." />
                </div>
                <div className="space-y-2">
                  <Label>National ID *</Label>
                  <Input value={newFarmer.nationalId} onChange={(e) => setNewFarmer((p) => ({ ...p, nationalId: e.target.value }))} placeholder="Enter National ID" />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input value={newFarmer.location} onChange={(e) => setNewFarmer((p) => ({ ...p, location: e.target.value }))} placeholder="County / Area" />
                </div>
                <Button onClick={handleAddFarmer} className="w-full gradient-green text-primary-foreground">Register Farmer</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search farmers..." className="pl-10" />
      </div>

      {/* Mobile: Card List / Desktop: Table */}
      <div className="block sm:hidden space-y-3">
        {filtered.map((farmer, i) => (
          <motion.div
            key={farmer.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => navigate(`/farmers/${farmer.id}`)}
            className="glass-card rounded-xl p-4 cursor-pointer active:scale-[0.98] transition-transform"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="font-medium text-foreground">{farmer.name}</p>
              <div className="flex items-center gap-2">
                <Badge variant={farmer.isActive ? 'default' : 'secondary'} className={farmer.isActive ? 'bg-success text-success-foreground' : ''}>
                  {farmer.isActive ? 'Active' : 'Inactive'}
                </Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button onClick={(e) => e.stopPropagation()} className="p-1 rounded hover:bg-muted">
                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={(e) => { e.stopPropagation(); setBlacklistTarget(farmer); setBlacklistOpen(true); }}
                      className="text-destructive"
                    >
                      Blacklist Farmer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{farmer.phone} · {farmer.location}</p>
            <p className="text-xs text-muted-foreground">Registered: {farmer.dateRegistered}</p>
          </motion.div>
        ))}
        {filtered.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">No farmers found.</div>
        )}
      </div>

      <div className="hidden sm:block glass-card overflow-hidden rounded-xl">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Name</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Phone</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Location</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Registered</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase">Status</th>
              <th className="px-4 py-3 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((farmer, i) => (
              <motion.tr
                key={farmer.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => navigate(`/farmers/${farmer.id}`)}
                className="group cursor-pointer border-b border-border/50 transition-colors hover:bg-muted/30"
              >
                <td className="px-4 py-3 font-medium text-foreground">{farmer.name}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{farmer.phone}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{farmer.location}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{farmer.dateRegistered}</td>
                <td className="px-4 py-3">
                  <Badge variant={farmer.isActive ? 'default' : 'secondary'} className={farmer.isActive ? 'bg-success text-success-foreground' : ''}>
                    {farmer.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        onClick={(e) => e.stopPropagation()}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted"
                      >
                        <MoreVertical className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={(e) => { e.stopPropagation(); setBlacklistTarget(farmer); setBlacklistOpen(true); }}
                        className="text-destructive"
                      >
                        Blacklist Farmer
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">No farmers found.</div>
        )}
      </div>

      {/* Blacklist Dialog */}
      <Dialog open={blacklistOpen} onOpenChange={setBlacklistOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Blacklist {blacklistTarget?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <p className="text-sm text-muted-foreground">Enter the farmer's National ID to confirm blacklisting.</p>
            <div className="space-y-2">
              <Label>National ID</Label>
              <Input value={blacklistId} onChange={(e) => setBlacklistId(e.target.value)} placeholder="Enter National ID" />
            </div>
            <Button onClick={handleBlacklist} variant="destructive" className="w-full">Confirm Blacklist</Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Farmers;

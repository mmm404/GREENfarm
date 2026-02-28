import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, MoreVertical, Search, Download, AlertCircle } from 'lucide-react';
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
import { validatePhone, validateNationalId, validateLocation } from '@/lib/validation';
import { searchCounties } from '@/services/locationService';
import { PHONE_STANDARDS, NATIONAL_ID_STANDARDS } from '@/constants/dataStandards';

const Farmers = () => {
  const [farmers, setFarmers] = useState<Farmer[]>(mockFarmers);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [blacklistOpen, setBlacklistOpen] = useState(false);
  const [blacklistTarget, setBlacklistTarget] = useState<Farmer | null>(null);
  const [blacklistId, setBlacklistId] = useState('');
  const [newFarmer, setNewFarmer] = useState({ name: '', phone: '', nationalId: '', location: '' });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string[] }>({});
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  const filtered = farmers.filter(
    (f) =>
      !f.isBlacklisted &&
      (f.name.toLowerCase().includes(search.toLowerCase()) ||
        f.location.toLowerCase().includes(search.toLowerCase()))
  );

  // Validate individual fields as user types
  const handlePhoneChange = (value: string) => {
    setNewFarmer((p) => ({ ...p, phone: value }));
    if (value) {
      const result = validatePhone(value);
      if (result.errors.length > 0) {
        setFormErrors((prev) => ({ ...prev, phone: result.errors }));
      } else {
        setFormErrors((prev) => {
          const { phone, ...rest } = prev;
          return rest;
        });
      }
    }
  };

  const handleNationalIdChange = (value: string) => {
    setNewFarmer((p) => ({ ...p, nationalId: value }));
    if (value) {
      const result = validateNationalId(value);
      if (result.errors.length > 0) {
        setFormErrors((prev) => ({ ...prev, nationalId: result.errors }));
      } else {
        setFormErrors((prev) => {
          const { nationalId, ...rest } = prev;
          return rest;
        });
      }
    }
  };

  const handleLocationChange = (value: string) => {
    setNewFarmer((p) => ({ ...p, location: value }));
    if (value && value.length >= 2) {
      // Show county suggestions
      const suggestions = searchCounties(value);
      setLocationSuggestions(suggestions.slice(0, 5));
      // Validate
      const result = validateLocation(value);
      if (result.errors.length > 0) {
        setFormErrors((prev) => ({ ...prev, location: result.errors }));
      } else {
        setFormErrors((prev) => {
          const { location, ...rest } = prev;
          return rest;
        });
      }
    } else {
      setLocationSuggestions([]);
    }
  };

  const handleAddFarmer = () => {
    const errors: { [key: string]: string[] } = {};

    // Validate name
    if (!newFarmer.name || newFarmer.name.trim().length < 2) {
      errors.name = ['Name must be at least 2 characters'];
    }

    // Validate phone
    if (!newFarmer.phone) {
      errors.phone = ['Phone number is required'];
    } else {
      const phoneResult = validatePhone(newFarmer.phone);
      if (!phoneResult.isValid) {
        errors.phone = phoneResult.errors;
      }
    }

    // Validate national ID
    if (!newFarmer.nationalId) {
      errors.nationalId = ['National ID is required'];
    } else {
      const idResult = validateNationalId(newFarmer.nationalId);
      if (!idResult.isValid) {
        errors.nationalId = idResult.errors;
      }
    }

    // Validate location
    if (newFarmer.location) {
      const locResult = validateLocation(newFarmer.location);
      if (!locResult.isValid) {
        errors.location = locResult.errors;
      }
    }

    // If errors, display and prevent submission
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast({ title: 'Validation Failed', description: 'Please fix all errors before submitting', variant: 'destructive' });
      return;
    }

    // All valid, create farmer
    const phoneResult = validatePhone(newFarmer.phone);
    const farmer: Farmer = {
      id: Date.now().toString(),
      name: newFarmer.name,
      phone: phoneResult.value || newFarmer.phone, // Use normalized phone
      nationalId: newFarmer.nationalId,
      location: newFarmer.location,
      dateRegistered: new Date().toISOString().split('T')[0],
      isActive: false,
      isBlacklisted: false,
      bookings: [],
    };
    setFarmers((prev) => [farmer, ...prev]);
    setNewFarmer({ name: '', phone: '', nationalId: '', location: '' });
    setFormErrors({});
    setLocationSuggestions([]);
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
                {/* Name */}
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    value={newFarmer.name}
                    onChange={(e) => setNewFarmer((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Enter full name"
                    className={formErrors.name ? 'border-destructive' : ''}
                  />
                  {formErrors.name && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.name[0]}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <Label>Phone Number * ({PHONE_STANDARDS.EXAMPLE})</Label>
                  <Input
                    value={newFarmer.phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="+254... or 07..."
                    className={formErrors.phone ? 'border-destructive' : ''}
                  />
                  {formErrors.phone && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.phone[0]}
                    </p>
                  )}
                </div>

                {/* National ID */}
                <div className="space-y-2">
                  <Label>National ID * ({NATIONAL_ID_STANDARDS.EXAMPLE})</Label>
                  <Input
                    value={newFarmer.nationalId}
                    onChange={(e) => handleNationalIdChange(e.target.value)}
                    placeholder="6-8 digits"
                    className={formErrors.nationalId ? 'border-destructive' : ''}
                  />
                  {formErrors.nationalId && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.nationalId[0]}
                    </p>
                  )}
                </div>

                {/* Location */}
                <div className="space-y-2 relative">
                  <Label>Location (County / Sub-county)</Label>
                  <Input
                    value={newFarmer.location}
                    onChange={(e) => handleLocationChange(e.target.value)}
                    placeholder="e.g., Kiambu, Limuru"
                    className={formErrors.location ? 'border-destructive' : ''}
                  />
                  {formErrors.location && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.location[0]}
                    </p>
                  )}
                  {/* Location suggestions */}
                  {locationSuggestions.length > 0 && (
                    <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg">
                      {locationSuggestions.map((county) => (
                        <button
                          key={county}
                          onClick={() => {
                            setNewFarmer((p) => ({ ...p, location: county }));
                            setLocationSuggestions([]);
                            setFormErrors((prev) => {
                              const { location, ...rest } = prev;
                              return rest;
                            });
                          }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-muted first:rounded-t-md last:rounded-b-md"
                        >
                          {county}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleAddFarmer}
                  disabled={Object.keys(formErrors).length > 0}
                  className="w-full gradient-green text-primary-foreground"
                >
                  Register Farmer
                </Button>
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

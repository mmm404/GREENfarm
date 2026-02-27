import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Minus, AlertTriangle, Wrench } from 'lucide-react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Tool } from '@/types';
import { mockTools } from '@/data/mockData';

const statusColors: Record<string, string> = {
  available: 'bg-success text-success-foreground',
  'in-use': 'bg-warning text-warning-foreground',
  maintenance: 'bg-destructive text-destructive-foreground',
};

const Tools = () => {
  const [tools, setTools] = useState<Tool[]>(mockTools);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string>('');
  const [newTool, setNewTool] = useState({ name: '', type: '' });
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleAddTool = () => {
    if (!newTool.name || !newTool.type) {
      toast({ title: 'Error', description: 'Please fill all fields', variant: 'destructive' });
      return;
    }
    const tool: Tool = {
      id: 't' + Date.now(),
      name: newTool.name,
      type: newTool.type,
      status: 'available',
      totalBookings: 0,
      totalRevenue: 0,
      needsMaintenance: false,
      powerConsumptionHistory: [],
    };
    setTools((prev) => [tool, ...prev]);
    setNewTool({ name: '', type: '' });
    setAddOpen(false);
    toast({ title: 'Tool added', description: `${tool.name} has been registered.` });
  };

  const handleDeleteTool = () => {
    if (!deleteTarget) return;
    const tool = tools.find((t) => t.id === deleteTarget);
    setTools((prev) => prev.filter((t) => t.id !== deleteTarget));
    setDeleteOpen(false);
    setDeleteTarget('');
    toast({ title: 'Tool removed', description: `${tool?.name} has been removed.` });
  };

  return (
    <DashboardLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tools</h1>
          <p className="text-sm text-muted-foreground">Manage tiller inventory</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Minus className="mr-2 h-4 w-4" /> Remove
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Remove Tool</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Select Tool</Label>
                  <Select value={deleteTarget} onValueChange={setDeleteTarget}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose tool to remove" />
                    </SelectTrigger>
                    <SelectContent>
                      {tools.map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleDeleteTool} variant="destructive" className="w-full">Remove Tool</Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gradient-green text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" /> Add Tool
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Tool</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Tool Name</Label>
                  <Input value={newTool.name} onChange={(e) => setNewTool((p) => ({ ...p, name: e.target.value }))} placeholder="KiliKawi Tiller X4" />
                </div>
                <div className="space-y-2">
                  <Label>Tool Type</Label>
                  <Input value={newTool.type} onChange={(e) => setNewTool((p) => ({ ...p, type: e.target.value }))} placeholder="Rotary Tiller" />
                </div>
                <Button onClick={handleAddTool} className="w-full gradient-green text-primary-foreground">Add Tool</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool, i) => (
          <motion.div
            key={tool.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <button
              onClick={() => navigate(`/tools/${tool.id}`)}
              className="glass-card group w-full rounded-xl p-6 text-left transition-all hover:shadow-xl hover:scale-[1.01]"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Wrench className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2">
                  {tool.needsMaintenance && (
                    <AlertTriangle className="h-5 w-5 text-warning animate-pulse" />
                  )}
                  <Badge className={statusColors[tool.status]}>{tool.status}</Badge>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-foreground">{tool.name}</h3>
              <p className="text-sm text-muted-foreground">{tool.type}</p>
              <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
                <span>{tool.totalBookings} bookings</span>
                <span>KES {tool.totalRevenue.toLocaleString()}</span>
              </div>
            </button>
          </motion.div>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default Tools;

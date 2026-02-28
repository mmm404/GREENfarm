import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, MapPin, Receipt, Zap, Phone, Calendar, User } from 'lucide-react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { mockFarmers } from '@/data/mockData';
import { useToast } from '@/hooks/use-toast';

const RATE_PER_KWH = 50;
const RATE_PER_ACRE = 500;

const FarmerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const farmer = mockFarmers.find((f) => f.id === id);

  if (!farmer) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center text-muted-foreground">Farmer not found.</div>
      </DashboardLayout>
    );
  }

  const powerData = farmer.bookings.map((b) => ({
    date: b.date,
    power: b.powerConsumed,
    area: b.areaCovered,
    cost: b.powerConsumed * RATE_PER_KWH + b.areaCovered * RATE_PER_ACRE,
  }));

  const handleExport = () => {
    const data = JSON.stringify(farmer, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farmer_${farmer.name.replace(/\s/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Exported', description: 'Farmer data saved.' });
  };

  const handleCheckout = (bookingId: string) => {
    toast({ title: 'STK Push Sent', description: "Payment request sent to farmer's phone via M-Pesa." });
  };

  return (
    <DashboardLayout>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/farmers')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-foreground truncate sm:text-2xl">{farmer.name}</h1>
            <p className="text-sm text-muted-foreground">{farmer.location}</p>
          </div>
          <Badge variant={farmer.isActive ? 'default' : 'secondary'} className={farmer.isActive ? 'bg-success text-success-foreground' : ''}>
            {farmer.isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} className="self-start sm:self-auto">
          <Download className="mr-2 h-4 w-4" /> Export
        </Button>
      </div>

      {/* Contact Info */}
      <Card className="mb-4 sm:mb-6 glass-card">
        <CardContent className="grid grid-cols-1 gap-3 py-4 sm:flex sm:flex-wrap sm:gap-6">
          <div className="flex items-center gap-2 text-sm">
            <Phone className="h-4 w-4 text-primary shrink-0" />
            <span>{farmer.phone}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-primary shrink-0" />
            <span>ID: {farmer.nationalId}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-primary shrink-0" />
            <span>Registered: {farmer.dateRegistered}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-primary shrink-0" />
            <span>{farmer.location}</span>
          </div>
        </CardContent>
      </Card>

      {/* Bookings */}
      <h2 className="mb-3 text-lg font-semibold text-foreground sm:mb-4">Booking History</h2>
      {farmer.bookings.length === 0 ? (
        <div className="glass-card rounded-xl p-8 text-center text-muted-foreground">No bookings yet.</div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {farmer.bookings.map((booking, i) => {
            const calculatedCost = booking.powerConsumed * RATE_PER_KWH + booking.areaCovered * RATE_PER_ACRE;
            return (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="glass-card">
                  <CardHeader className="pb-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <CardTitle className="text-sm sm:text-base">{booking.toolName} — {booking.date}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={booking.isPaid ? 'default' : 'destructive'} className={booking.isPaid ? 'bg-success text-success-foreground' : ''}>
                          {booking.isPaid ? 'Paid' : 'Pending'}
                        </Badge>
                        {!booking.isPaid && (
                          <Button size="sm" onClick={() => handleCheckout(booking.id)} className="gradient-green text-primary-foreground">
                            Checkout
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
                      {/* GPS Panel */}
                      <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-4">
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                          <MapPin className="h-4 w-4 text-primary" /> GPS Movement
                        </div>
                        <div className="space-y-1">
                          {booking.gpsData.map((point, j) => (
                            <p key={j} className="text-xs text-muted-foreground">
                              Point {j + 1}: {point.lat.toFixed(4)}, {point.lng.toFixed(4)}
                            </p>
                          ))}
                        </div>
                      </div>

                      {/* Receipt Panel */}
                      <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-4">
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                          <Receipt className="h-4 w-4 text-primary" /> Payment Info
                        </div>
                        <div className="space-y-1 text-xs text-muted-foreground">
                          <p>Down Payment: KES {booking.downPayment.toLocaleString()}</p>
                          <p>Power: {booking.powerConsumed} kWh × KES {RATE_PER_KWH}</p>
                          <p>Area: {booking.areaCovered} acres × KES {RATE_PER_ACRE}</p>
                          <p className="mt-2 text-sm font-semibold text-foreground">
                            Total: KES {calculatedCost.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Power Panel */}
                      <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-4">
                        <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                          <Zap className="h-4 w-4 text-warning" /> Power Consumption
                        </div>
                        <p className="text-2xl font-bold text-foreground">{booking.powerConsumed} kWh</p>
                        <p className="text-xs text-muted-foreground">{booking.areaCovered} acres covered</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Power Consumption Chart */}
      {powerData.length > 0 && (
        <Card className="mt-4 sm:mt-6 glass-card">
          <CardHeader>
            <CardTitle className="text-base">Power Consumption Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={powerData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(140 15% 88%)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(150 10% 45%)" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(150 10% 45%)" />
                <Tooltip />
                <Line type="monotone" dataKey="power" stroke="hsl(145 63% 32%)" strokeWidth={2} dot={{ fill: 'hsl(145 63% 32%)' }} name="Power (kWh)" />
                <Line type="monotone" dataKey="cost" stroke="hsl(38 92% 50%)" strokeWidth={2} dot={{ fill: 'hsl(38 92% 50%)' }} name="Cost (KES)" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
};

export default FarmerDetail;

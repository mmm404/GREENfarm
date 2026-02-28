import React, { useState } from 'react';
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
import { GoogleMapsGPSTrail } from '@/components/GoogleMapsGPSTrail';
import { useGPSDataWithPower } from '@/hooks/useApi';


const RATE_PER_KWH = 50;
const RATE_PER_ACRE = 500;

const FarmerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const originalFarmer = mockFarmers.find((f) => f.id === id);

  if (!originalFarmer) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center text-muted-foreground">Farmer not found.</div>
      </DashboardLayout>
    );
  }

  // local copy to allow adding/modifying bookings
  const [farmer, setFarmer] = useState(originalFarmer);
  const [bookings, setBookings] = useState(originalFarmer.bookings || []);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(bookings[0]?.id || null);

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId) || null;

  // derived power history for all bookings (for trend chart)
  const powerData = bookings.map((b) => ({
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

  const handleStkPush = () => {
    toast({ title: 'STK Push Sent', description: "Payment request sent to farmer's phone via M-Pesa." });
  };

  const handleSimulatePayment = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, isPaid: true } : b))
    );
    toast({ title: 'Payment Received', description: 'Down payment has been credited.' });
  };

  const handleTerminateSession = (bookingId: string) => {
    const b = bookings.find((x) => x.id === bookingId);
    if (!b) return;
    const cost = b.powerConsumed * RATE_PER_KWH + b.areaCovered * RATE_PER_ACRE;
    // simple receipt alert
    alert(`=== KILIKAWI RENTAL RECEIPT ===\n` +
      `Date: ${b.date}\n` +
      `Farmer: ${farmer.name} (ID: ${farmer.nationalId})\n` +
      `Power used: ${b.powerConsumed} kWh\n` +
      `Area covered: ${b.areaCovered} acres\n` +
      `Rate: KES ${RATE_PER_KWH}/kWh, KES ${RATE_PER_ACRE}/acre\n` +
      `-------------------------------------\n` +
      `TOTAL DUE: KES ${cost.toLocaleString()}\n` +
      `\n(This document serves as a formal receipt under Kenyan law.` +
      ` Terms and conditions apply. Thank you for using Kilikawi services.)`);
  };

  const handleLaunchRental = () => {
    const newId = `b${Date.now()}`;
    const newBooking = {
      id: newId,
      farmerId: farmer.id,
      toolId: 't1',
      toolName: 'KiliKawi Tiller',
      date: new Date().toISOString().split('T')[0],
      endDate: '',
      powerConsumed: 0,
      areaCovered: 0,
      totalCost: 0,
      isPaid: false,
      downPayment: 1000,
      gpsData: [],
    } as any;
    setBookings((prev) => [...prev, newBooking]);
    setSelectedBookingId(newId);
    handleStkPush();
  };

  // power/time series for selected booking using gps data
  const { data: gpsPoints = [], isLoading: gpsLoading } = useGPSDataWithPower(selectedBooking?.id || null, 1000);
  const bookingChartData = gpsPoints.map((p: any, idx: number) => ({
    time: new Date(p.timestamp).toLocaleTimeString(),
    power: p.power,
  }));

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
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
          <Button variant="outline" size="sm" onClick={handleLaunchRental}>
            Launch Rental
          </Button>
        </div>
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

      {/* session selector */}
      <div className="mb-4 flex items-center gap-4">
        <label>
          <span className="text-sm font-medium mr-2">Booking:</span>
          <select
            className="border rounded px-2 py-1"
            value={selectedBookingId || ''}
            onChange={(e) => setSelectedBookingId(e.target.value)}
          >
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.date} – {b.toolName}
              </option>
            ))}
          </select>
        </label>
        {selectedBooking && !selectedBooking.isPaid && (
          <button
            className="text-xs text-primary underline"
            onClick={() => handleSimulatePayment(selectedBooking.id)}
          >
            Simulate Payment
          </button>
        )}
        {selectedBooking && selectedBooking.isPaid && (
          <button
            className="text-xs text-danger underline"
            onClick={() => handleTerminateSession(selectedBooking.id)}
          >
            Terminate Session
          </button>
        )}
      </div>

      {/* main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* map side */}
        <div className="relative">
          {selectedBooking && !selectedBooking.isPaid && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/80">
              <span className="text-sm font-medium text-muted-foreground">Waiting for down payment</span>
            </div>
          )}
          {selectedBooking && (
            <GoogleMapsGPSTrail
              points={
                gpsPoints && gpsPoints.length > 0
                  ? gpsPoints
                  : selectedBooking.gpsData?.map((p: any) => ({ latitude: p.lat, longitude: p.lng, power: selectedBooking.powerConsumed || 0 })) || []
              }
              title={selectedBooking.date}
              height={400}
              isLoading={gpsLoading}
              bookingId={selectedBooking.id}
            />
          )}
        </div>

        {/* details side */}
        <div className="space-y-4">
          {selectedBooking ? (
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-base">Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>Tool: {selectedBooking.toolName}</p>
                <p>Date: {selectedBooking.date}</p>
                <p>Area covered: {selectedBooking.areaCovered} acres</p>
                <p>Power consumed: {selectedBooking.powerConsumed} kWh</p>
                <p>Down payment: KES {selectedBooking.downPayment.toLocaleString()}</p>
                <p>Status: {selectedBooking.isPaid ? 'Paid' : 'Waiting payment'}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="text-center text-muted-foreground">Select a booking to view details.</div>
          )}

          {/* booking power chart */}
          {bookingChartData.length > 0 && (
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-base">Power Trend (session)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={bookingChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(140 15% 88%)" />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="hsl(150 10% 45%)" />
                    <YAxis tick={{ fontSize: 10 }} stroke="hsl(150 10% 45%)" />
                    <Tooltip />
                    <Line type="monotone" dataKey="power" stroke="hsl(145 63% 32%)" strokeWidth={2} dot={false} name="Power (kW)" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* overall power consumption chart */}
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

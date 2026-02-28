import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Zap, MapPin, Calendar } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import DashboardLayout from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { mockTools, mockFarmers } from '@/data/mockData';
import { GoogleMapsGPSTrail } from '@/components/GoogleMapsGPSTrail';
import { useGPSDataWithPower } from '@/hooks/useApi';

const statusColors: Record<string, string> = {
  available: 'bg-success text-success-foreground',
  'in-use': 'bg-warning text-warning-foreground',
  maintenance: 'bg-destructive text-destructive-foreground',
};

const ToolDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const tool = mockTools.find((t) => t.id === id);

  if (!tool) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center text-muted-foreground">Tool not found.</div>
      </DashboardLayout>
    );
  }

  const chartData = tool.powerConsumptionHistory.map((h) => {
    const farmer = mockFarmers.find((f) => f.id === h.farmerId);
    return { ...h, farmerName: farmer?.name || 'Unknown' };
  });

  const rates = tool.powerConsumptionHistory.map((h) => h.rate);
  const isSpiking = rates.length >= 3 && rates[rates.length - 1] > rates[0] * 1.5;

  const initialToolBookings = mockFarmers
    .flatMap((f) =>
      f.bookings
        .filter((b) => b.toolId === tool.id)
        .map((b) => ({ ...b, farmerName: f.name, farmerId: f.id }))
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const [toolBookings, setToolBookings] = useState(initialToolBookings);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(initialToolBookings[0]?.id || null);
  const selectedBooking = toolBookings.find((b) => b.id === selectedBookingId) || null;

  // fetch gps data for selected booking
  const { data: liveGps = [], isLoading: liveLoading } = useGPSDataWithPower(selectedBooking?.id || null, 100);
  const pts =
    liveGps && liveGps.length > 0
      ? liveGps
      : selectedBooking?.gpsData?.map((p: any) => ({ latitude: p.lat, longitude: p.lng, power: selectedBooking?.totalCost || 0 })) || [];

  return (
    <DashboardLayout>
      <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/tools')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-foreground truncate sm:text-2xl">{tool.name}</h1>
            <p className="text-sm text-muted-foreground">{tool.type}</p>
          </div>
          <Badge className={statusColors[tool.status]}>{tool.status}</Badge>
          {(tool.needsMaintenance || isSpiking) && (
            <div className="flex items-center gap-1 text-warning">
              <AlertTriangle className="h-5 w-5 animate-pulse" />
              <span className="text-xs font-medium hidden sm:inline">Maintenance Needed</span>
            </div>
          )}
        </div>
      </div>

      {/* selector and split layout */}
      <div className="mb-4">
        <label className="text-sm font-medium mr-2">Select Session:</label>
        <select
          className="border rounded px-2 py-1"
          value={selectedBookingId || ''}
          onChange={(e) => setSelectedBookingId(e.target.value)}
        >
          {toolBookings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.date} – {b.farmerName}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          {selectedBooking ? (
            <GoogleMapsGPSTrail
              points={pts}
              title={selectedBooking.date}
              height={400}
              isLoading={liveLoading}
              bookingId={selectedBooking.id}
            />
          ) : (
            <div className="h-56 flex items-center justify-center text-muted-foreground">
              No session selected.
            </div>
          )}
        </div>
        <div className="space-y-4">
          {selectedBooking ? (
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-base">Session Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>Date: {selectedBooking.date}</p>
                <p>Farmer: {selectedBooking.farmerName}</p>
                <p>Power consumed: {selectedBooking.powerConsumed} kWh</p>
                <p>Area: {selectedBooking.areaCovered} acres</p>
                <p>Status: {selectedBooking.isPaid ? 'Paid' : 'Pending'}</p>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      {/* Booking History */}
      <Card className="mt-4 sm:mt-6 glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4 text-primary" />
            Booking History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Mobile cards */}
          <div className="block sm:hidden space-y-3">
            {toolBookings.map((booking) => (
              <div key={booking.id} className="rounded-lg border border-border p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-muted-foreground">{booking.date}</span>
                  <Badge variant={booking.isPaid ? 'default' : 'destructive'} className={booking.isPaid ? 'bg-success text-success-foreground' : ''}>
                    {booking.isPaid ? 'Paid' : 'Pending'}
                  </Badge>
                </div>
                <button
                  onClick={() => navigate(`/farmers/${booking.farmerId}`)}
                  className="text-sm text-primary hover:underline"
                >
                  {booking.farmerName}
                </button>
                <p className="text-xs text-muted-foreground mt-1">KES {booking.totalCost.toLocaleString()}</p>
              </div>
            ))}
            {toolBookings.length === 0 && (
              <p className="p-6 text-center text-muted-foreground">No bookings yet.</p>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground uppercase">Date</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground uppercase">Farmer</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground uppercase">Revenue</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground uppercase">Status</th>
                </tr>
              </thead>
              <tbody>
                {toolBookings.map((booking) => (
                  <tr key={booking.id} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="px-3 py-2 text-sm">{booking.date}</td>
                    <td className="px-3 py-2">
                      <button onClick={() => navigate(`/farmers/${booking.farmerId}`)} className="text-sm text-primary hover:underline">
                        {booking.farmerName}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-sm">KES {booking.totalCost.toLocaleString()}</td>
                    <td className="px-3 py-2">
                      <Badge variant={booking.isPaid ? 'default' : 'destructive'} className={booking.isPaid ? 'bg-success text-success-foreground' : ''}>
                        {booking.isPaid ? 'Paid' : 'Pending'}
                      </Badge>
                    </td>
                  </tr>
                ))}
                {toolBookings.length === 0 && (
                  <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No bookings yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
};

export default ToolDetail;

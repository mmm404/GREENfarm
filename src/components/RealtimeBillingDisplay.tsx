import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BillingDetails } from '@/types';
import { DollarSign, AlertCircle } from 'lucide-react';

interface RealtimeBillingProps {
  billing: BillingDetails;
  isActive: boolean;
  title?: string;
}

export const RealtimeBillingDisplay: React.FC<RealtimeBillingProps> = ({
  billing,
  isActive,
  title = 'Real-Time Billing',
}) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <Card className={isActive ? 'border-green-500 border-2' : ''}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-600" />
              {title}
            </CardTitle>
            <CardDescription>
              {isActive ? 'Booking in progress' : 'Booking completed'}
            </CardDescription>
          </div>
          {isActive && <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse" />}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 p-3 rounded">
              <p className="text-sm text-gray-600">Power Consumed</p>
              <p className="text-lg font-bold">{billing.totalPowerConsumed.toFixed(2)} kWh</p>
            </div>
            <div className="bg-green-50 p-3 rounded">
              <p className="text-sm text-gray-600">Area Covered</p>
              <p className="text-lg font-bold">{billing.areaCovered.toFixed(2)} acres</p>
            </div>
          </div>

          {/* Cost Breakdown */}
          <div className="border-t pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Power Cost ({billing.powerRate} KES/kWh)</span>
              <span className="font-semibold">{formatCurrency(billing.powerCost)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Area Cost ({billing.areaRate} KES/acre)</span>
              <span className="font-semibold">{formatCurrency(billing.areaCost)}</span>
            </div>
            {billing.downPayment > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Down Payment</span>
                <span className="font-semibold">-{formatCurrency(billing.downPayment)}</span>
              </div>
            )}
          </div>

          {/* Total */}
          <div className="border-t pt-4 mt-4">
            <div className="flex justify-between items-center mb-3">
              <span className="text-lg font-bold">Total Cost</span>
              <span className="text-2xl font-bold text-green-600">
                {formatCurrency(billing.totalCost)}
              </span>
            </div>
            {billing.remainingBalance > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-yellow-900">Remaining Balance</p>
                    <p className="text-lg font-bold text-yellow-900">
                      {formatCurrency(billing.remainingBalance)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Status Indicator */}
          <div className="flex items-center gap-2 text-xs text-gray-500 mt-4">
            <div className="h-2 w-2 bg-gray-400 rounded-full" />
            Updated in real-time
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

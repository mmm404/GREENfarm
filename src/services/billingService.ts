import { BillingDetails, Booking, Tool } from '@/types';

export class BillingCalculator {
  /**
   * Calculate billing for a booking based on power consumption and area coverage
   * Formula: (powerConsumed * powerRate) + (areaCovered * areaRate) - downPayment
   */
  static calculateBilling(
    powerConsumed: number,
    areaCovered: number,
    tool: Tool,
    downPayment: number = 0
  ): BillingDetails {
    const powerRate = tool.powerConsumptionRate || 10; // Default rate per kWh
    const areaRate = 50; // Default rate per acre

    const powerCost = powerConsumed * powerRate;
    const areaCost = areaCovered * areaRate;
    const totalCost = powerCost + areaCost;
    const remainingBalance = totalCost - downPayment;

    return {
      powerRate,
      areaRate,
      totalPowerConsumed: powerConsumed,
      areaCovered,
      powerCost,
      areaCost,
      downPayment,
      totalCost,
      remainingBalance,
    };
  }

  /**
   * Calculate real-time billing as tool is being used
   * This would be called periodically during an active booking
   */
  static calculateRealtimeBilling(
    elapsedMinutes: number,
    currentPowerConsumption: number,
    distanceCovered: number,
    hourlyRate: number,
    powerRate: number,
    areaRate: number,
    downPayment: number = 0
  ): BillingDetails {
    const hours = elapsedMinutes / 60;
    const powerCost = currentPowerConsumption * powerRate;
    const areaCost = distanceCovered * areaRate;
    const totalCost = (hours * hourlyRate) + powerCost + areaCost;
    const remainingBalance = totalCost - downPayment;

    return {
      powerRate,
      areaRate,
      totalPowerConsumed: currentPowerConsumption,
      areaCovered: distanceCovered,
      powerCost,
      areaCost: hours * hourlyRate,
      downPayment,
      totalCost,
      remainingBalance,
    };
  }

  /**
   * Detect if tool needs maintenance based on power consumption pattern
   */
  static checkMaintenanceNeeded(
    powerConsumptionHistory: Array<{ timestamp: Date; power: number }>,
    threshold: number = 500
  ): boolean {
    if (powerConsumptionHistory.length < 5) return false;

    const recent = powerConsumptionHistory.slice(-5);
    const avgPower = recent.reduce((sum, log) => sum + log.power, 0) / recent.length;

    return avgPower > threshold;
  }

  /**
   * Calculate invoice amount from a booking
   */
  static generateInvoiceAmount(billing: BillingDetails): number {
    return Math.round(billing.totalCost * 100) / 100;
  }

  /**
   * Apply tax to invoice amount (default 8% VAT for Kenya)
   */
  static applyTax(amount: number, taxRate: number = 0.08): number {
    return Math.round(amount * (1 + taxRate) * 100) / 100;
  }
}

export class PaymentCalculator {
  /**
   * Calculate remaining balance after down payment
   */
  static calculateRemainingBalance(totalAmount: number, downPayment: number): number {
    return Math.max(0, totalAmount - downPayment);
  }

  /**
   * Check if down payment meets minimum requirement (usually 20% of total)
   */
  static isDownPaymentSufficient(downPayment: number, totalAmount: number, minPercentage: number = 0.2): boolean {
    return downPayment >= (totalAmount * minPercentage);
  }

  /**
   * Calculate payment splits for installments
   */
  static calculateInstallments(remainingBalance: number, numberOfInstallments: number = 3): number[] {
    const installmentAmount = remainingBalance / numberOfInstallments;
    return Array(numberOfInstallments).fill(installmentAmount);
  }
}

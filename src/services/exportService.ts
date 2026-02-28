import { Farmer, Tool, Booking, Invoice } from '@/types';
import { ExportedData, ExportDataType } from '@/types/admin';
import { getCurrentAdmin, logDataExport } from './adminService';
import { mockFarmers, mockTools } from '@/data/mockData';

/**
 * Export utilities for CSV, PDF generation, and admin-level data exports
 */
export class ExportService {
  /**
   * Export farmers data as CSV
   */
  static exportFarmersAsCSV(farmers: Farmer[]): void {
    const headers = ['ID', 'Name', 'Phone', 'National ID', 'Location', 'Registered', 'Status'];
    const rows = farmers.map((farmer) => [
      farmer.id,
      farmer.name || '',
      farmer.phone || farmer.phoneNumber || '',
      farmer.nationalId,
      farmer.location || '',
      farmer.dateRegistered || farmer.registrationDate || '',
      farmer.status || (farmer.isActive ? 'Active' : 'Inactive'),
    ]);

    this.downloadCSV(headers, rows, 'farmers.csv');
  }

  /**
   * Export tools data as CSV
   */
  static exportToolsAsCSV(tools: Tool[]): void {
    const headers = ['ID', 'Name', 'Type', 'Hourly Rate', 'Daily Rate', 'Power Consumption Rate', 'Status'];
    const rows = tools.map((tool) => [
      tool.id,
      tool.name,
      tool.type || 'Equipment',
      tool.hourlyRate || '',
      tool.dailyRate || '',
      tool.powerConsumptionRate,
      tool.status || (tool.isActive ? 'Available' : 'Unavailable'),
    ]);

    this.downloadCSV(headers, rows, 'tools.csv');
  }

  /**
   * Export bookings data as CSV
   */
  static exportBookingsAsCSV(bookings: Booking[]): void {
    const headers = ['ID', 'Farmer ID', 'Tool ID', 'Tool Name', 'Date', 'Power Consumed', 'Area Covered', 'Total Cost', 'Payment Status'];
    const rows = bookings.map((booking) => [
      booking.id,
      booking.farmerId,
      booking.toolId,
      booking.toolName || '',
      booking.date || booking.startTime || '',
      booking.powerConsumed || '',
      booking.areaCovered || '',
      booking.totalCost || '',
      booking.paymentStatus || (booking.isPaid ? 'Paid' : 'Pending'),
    ]);

    this.downloadCSV(headers, rows, 'bookings.csv');
  }

  /**
   * Generic CSV download helper
   */
  private static downloadCSV(headers: string[], rows: any[][], filename: string): void {
    const csv = [
      headers.join(','),
      ...rows.map((row) =>
        row.map((cell) => {
          // Escape quotes and wrap in quotes if contains comma or quote
          const cellStr = String(cell);
          if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        }).join(',')
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Generate a simple HTML invoice for printing
   */
  static generateInvoiceHTML(invoice: Invoice, farmerName?: string): string {
    const currentDate = new Date().toLocaleDateString();
    const issuedDate = invoice.issuedDate ? new Date(invoice.issuedDate).toLocaleDateString() : currentDate;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; color: #333; }
          .invoice { max-width: 800px; margin: 40px auto; padding: 40px; border: 1px solid #ddd; }
          header { text-align: center; margin-bottom: 40px; border-bottom: 3px solid #22c55e; padding-bottom: 20px; }
          .logo { font-size: 28px; font-weight: bold; color: #22c55e; margin-bottom: 10px; }
          .company-info { font-size: 12px; color: #666; }
          .invoice-details { display: flex; justify-content: space-between; margin-bottom: 40px; font-size: 14px; }
          .invoice-number { font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
          th { background-color: #f0f0f0; padding: 10px; text-align: left; font-weight: bold; border-bottom: 2px solid #22c55e; }
          td { padding: 10px; border-bottom: 1px solid #eee; }
          .totals { float: right; width: 300px; }
          .total-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
          .total-row.grand-total { border-bottom: 2px solid #22c55e; font-weight: bold; font-size: 16px; padding: 15px 0; }
          .amount { text-align: right; font-weight: bold; }
          footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
          @media print { body { margin: 0; padding: 0; } .invoice { border: none; } }
        </style>
      </head>
      <body>
        <div class="invoice">
          <header>
            <div class="logo">KILIKAWI</div>
            <div class="company-info">Green Farm Equipment Services</div>
          </header>

          <div class="invoice-details">
            <div>
              <div class="invoice-number">Invoice #${invoice.invoiceNumber}</div>
              <div>Issued: ${issuedDate}</div>
              <div>Due: ${invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'On Demand'}</div>
            </div>
            <div>
              <div><strong>Bill To:</strong></div>
              <div>${farmerName || 'Farmer'}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align: right;">Amount (KES)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Equipment Rental & Usage</td>
                <td class="amount">${(invoice.amount || 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <div class="totals">
            <div class="total-row">
              <span>Subtotal:</span>
              <span>${(invoice.amount || 0).toFixed(2)}</span>
            </div>
            <div class="total-row">
              <span>Tax (VAT):</span>
              <span>${(invoice.tax || 0).toFixed(2)}</span>
            </div>
            <div class="total-row grand-total">
              <span>Total Amount Due:</span>
              <span>KES ${(invoice.totalAmount || 0).toFixed(2)}</span>
            </div>
          </div>

          <div style="clear: both; margin-top: 40px;">
            <h4>Payment Instructions</h4>
            <p style="margin-top: 10px;">Please make payment within 30 days of invoice date.</p>
            <p>For USSD payments, dial *190*1*#</p>
          </div>

          <footer>
            <p>Thank you for using KILIKAWI Green Farm Services</p>
            <p>Invoice #${invoice.invoiceNumber} | Generated on ${currentDate}</p>
          </footer>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Print invoice to browser
   */
  static printInvoice(invoice: Invoice, farmerName?: string): void {
    const html = this.generateInvoiceHTML(invoice, farmerName);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
    }
  }

  /**
   * Download invoice as HTML file
   */
  static downloadInvoiceAsHTML(invoice: Invoice, farmerName?: string): void {
    const html = this.generateInvoiceHTML(invoice, farmerName);
    const blob = new Blob([html], { type: 'text/html' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `invoice-${invoice.invoiceNumber}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * ============================================
   * ADMIN-LEVEL DATA EXPORTS (Master Admin Only)
   * ============================================
   */

  /**
   * Export all system data within date range
   */
  static exportAllSystemData(startDate?: string, endDate?: string): ExportedData | null {
    const currentAdmin = getCurrentAdmin();

    if (!currentAdmin?.isMasterAdmin) {
      return null;
    }

    const dataTypes: ExportDataType[] = ['all'];
    const exported: ExportedData = {
      exportId: `export-${Date.now()}`,
      exportedBy: currentAdmin.id,
      exportedByUsername: currentAdmin.username,
      exportDate: new Date().toISOString(),
      dateRange: {
        start: startDate || '',
        end: endDate || '',
      },
      dataTypes,
      csvFiles: {},
      recordCounts: {},
    };

    // Generate all CSV files
    exported.csvFiles['farmers.csv'] = this.generateFarmersCSV(startDate, endDate);
    exported.csvFiles['tools.csv'] = this.generateToolsCSV(startDate, endDate);
    exported.csvFiles['bookings.csv'] = this.generateBookingsCSV(startDate, endDate);
    exported.csvFiles['payments.csv'] = this.generatePaymentsCSV(startDate, endDate);
    exported.csvFiles['gps_trails.csv'] = this.generateGPSCSV(startDate, endDate);
    exported.csvFiles['power_metrics.csv'] = this.generatePowerCSV(startDate, endDate);
    exported.csvFiles['admins.csv'] = this.generateAdminsCSV();
    exported.csvFiles['activity_logs.csv'] = this.generateActivityLogsCSV(startDate, endDate);

    // Calculate record counts
    Object.entries(exported.csvFiles).forEach(([key, content]) => {
      const lines = content.split('\n');
      exported.recordCounts[key.replace('.csv', '')] = Math.max(0, lines.length - 1); // Exclude header
    });

    // Log the export
    logDataExport(dataTypes, { start: startDate || '', end: endDate || '' });

    return exported;
  }

  /**
   * Generate CSV for farmers data with date filtering
   */
  private static generateFarmersCSV(startDate?: string, endDate?: string): string {
    const data = this.filterByDateRange(mockFarmers, 'registeredDate', startDate, endDate);
    const headers = ['ID', 'Name', 'Phone', 'National ID', 'Location', 'County', 'Area (acres)', 'Registered Date', 'Status'];
    const rows = data.map((farmer: any) => [
      farmer.id,
      farmer.name || '',
      farmer.phone || farmer.phoneNumber || '',
      farmer.nationalId || '',
      farmer.location || '',
      farmer.county || '',
      farmer.area || '',
      farmer.registeredDate || farmer.dateRegistered || '',
      farmer.status || 'active',
    ]);
    return this.convertToCSV(headers, rows);
  }

  /**
   * Generate CSV for tools data with date filtering
   */
  private static generateToolsCSV(startDate?: string, endDate?: string): string {
    const data = this.filterByDateRange(mockTools, 'createdDate', startDate, endDate);
    const headers = ['ID', 'Name', 'Type', 'Model', 'Manufacturer', 'Owner', 'Power (kW)', 'Created Date', 'Status'];
    const rows = data.map((tool: any) => [
      tool.id,
      tool.name || '',
      tool.type || '',
      tool.model || '',
      tool.manufacturer || '',
      tool.owner || '',
      tool.power || '',
      tool.createdDate || '',
      tool.status || 'active',
    ]);
    return this.convertToCSV(headers, rows);
  }

  /**
   * Generate CSV for bookings data with date filtering
   */
  private static generateBookingsCSV(startDate?: string, endDate?: string): string {
    // Extract bookings from farmers
    const bookings: any[] = [];
    mockFarmers.forEach((farmer) => {
      if (farmer.bookings && farmer.bookings.length > 0) {
        farmer.bookings.forEach((booking) => {
          bookings.push({
            id: booking.id,
            farmerId: booking.farmerId,
            toolId: booking.toolId,
            bookingDate: booking.date,
            duration: booking.endDate ? 1 : 0, // Simplified
            area: booking.areaCovered || '',
            status: 'completed',
            cost: booking.totalCost || '',
            distance: '', // Mock data
          });
        });
      }
    });
    const data = this.filterByDateRange(bookings, 'bookingDate', startDate, endDate);
    const headers = ['ID', 'Farmer ID', 'Tool ID', 'Booking Date', 'Duration (hours)', 'Area (acres)', 'Status', 'Cost (KES)', 'Distance (km)'];
    const rows = data.map((booking: any) => [
      booking.id,
      booking.farmerId || '',
      booking.toolId || '',
      booking.bookingDate || '',
      booking.duration || '',
      booking.area || '',
      booking.status || 'completed',
      booking.cost || '',
      booking.distance || '',
    ]);
    return this.convertToCSV(headers, rows);
  }

  /**
   * Generate CSV for payments data with date filtering
   */
  private static generatePaymentsCSV(startDate?: string, endDate?: string): string {
    // Extract payments from bookings
    const payments: any[] = [];
    mockFarmers.forEach((farmer) => {
      if (farmer.bookings && farmer.bookings.length > 0) {
        farmer.bookings.forEach((booking) => {
          payments.push({
            id: `pay-${booking.id}`,
            bookingId: booking.id,
            farmerId: booking.farmerId,
            amount: booking.totalCost || 0,
            currency: 'KES',
            method: booking.isPaid ? 'M-Pesa' : 'Pending',
            status: booking.isPaid ? 'completed' : 'pending',
            paymentDate: booking.date,
          });
        });
      }
    });
    const data = this.filterByDateRange(payments, 'paymentDate', startDate, endDate);
    const headers = ['ID', 'Booking ID', 'Farmer ID', 'Amount (KES)', 'Currency', 'Payment Method', 'Status', 'Payment Date'];
    const rows = data.map((payment: any) => [
      payment.id || '',
      payment.bookingId || '',
      payment.farmerId || '',
      payment.amount || '',
      payment.currency || 'KES',
      payment.method || '',
      payment.status || 'completed',
      payment.paymentDate || '',
    ]);
    return this.convertToCSV(headers, rows);
  }

  /**
   * Generate CSV for GPS trails with date filtering
   */
  private static generateGPSCSV(startDate?: string, endDate?: string): string {
    // Extract GPS data from bookings
    const gpsData: any[] = [];
    mockFarmers.forEach((farmer) => {
      if (farmer.bookings && farmer.bookings.length > 0) {
        farmer.bookings.forEach((booking) => {
          if (booking.gpsData && booking.gpsData.length > 0) {
            gpsData.push({
              bookingId: booking.id,
              farmerId: booking.farmerId,
              toolId: booking.toolId,
              timestamp: booking.date,
              points: booking.gpsData.length,
              distance: '',
            });
          }
        });
      }
    });
    const data = this.filterByDateRange(gpsData, 'timestamp', startDate, endDate);
    const headers = ['Booking ID', 'Farmer ID', 'Tool ID', 'Timestamp', 'GPS Points Count', 'Distance (km)'];
    const rows = data.map((item: any) => [item.bookingId, item.farmerId, item.toolId, item.timestamp, item.points, item.distance]);
    return this.convertToCSV(headers, rows);
  }

  /**
   * Generate CSV for power metrics with date filtering
   */
  private static generatePowerCSV(startDate?: string, endDate?: string): string {
    // Mock power data from bookings
    const powerData: any[] = [];
    mockFarmers.forEach((farmer) => {
      if (farmer.bookings && farmer.bookings.length > 0) {
        farmer.bookings.forEach((booking) => {
          powerData.push({
            bookingId: booking.id,
            toolId: booking.toolId,
            timestamp: booking.date,
            avgPower: (booking.powerConsumed || 0) / 2,
            peakPower: booking.powerConsumed || 0,
            energyUsed: booking.powerConsumed || 0,
          });
        });
      }
    });
    const data = this.filterByDateRange(powerData, 'timestamp', startDate, endDate);
    const headers = ['Booking ID', 'Tool ID', 'Timestamp', 'Avg Power (kW)', 'Peak Power (kW)', 'Energy Used (kWh)'];
    const rows = data.map((item: any) => [item.bookingId, item.toolId, item.timestamp, item.avgPower, item.peakPower, item.energyUsed]);
    return this.convertToCSV(headers, rows);
  }

  /**
   * Generate CSV for admin accounts (no passwords)
   */
  private static generateAdminsCSV(): string {
    const adminData = [
      {
        id: 'master-admin',
        username: 'master_admin',
        role: 'Master Admin',
        status: 'active',
        createdAt: '2026-01-01',
        lastLogin: new Date().toISOString(),
      },
    ];
    const headers = ['ID', 'Username', 'Role', 'Status', 'Created At', 'Last Login'];
    const rows = adminData.map((admin) => [admin.id, admin.username, admin.role, admin.status, admin.createdAt, admin.lastLogin]);
    return this.convertToCSV(headers, rows);
  }

  /**
   * Generate CSV for activity logs with date filtering
   */
  private static generateActivityLogsCSV(startDate?: string, endDate?: string): string {
    // In production: query from database
    // For now: return empty CSV with headers
    const headers = ['ID', 'Admin ID', 'Admin Username', 'Action', 'Success', 'Timestamp', 'Details', 'IP Address'];
    const rows: any[] = [];
    return this.convertToCSV(headers, rows);
  }

  /**
   * Helper: Filter array by date range
   */
  private static filterByDateRange(items: any[], dateField: string, startDate?: string, endDate?: string): any[] {
    return items.filter((item) => {
      if (!startDate && !endDate) return true;
      const itemDate = new Date(item[dateField]);
      if (startDate && itemDate < new Date(startDate)) return false;
      if (endDate && itemDate > new Date(endDate)) return false;
      return true;
    });
  }

  /**
   * Helper: Convert headers and rows to CSV string
   */
  private static convertToCSV(headers: string[], rows: any[][]): string {
    const headerRow = headers.join(',');
    const dataRows = rows.map((row) =>
      row
        .map((cell) => {
          const cellStr = String(cell || '');
          if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        })
        .join(',')
    );
    return [headerRow, ...dataRows].join('\n');
  }

  /**
   * Download all exported CSVs
   */
  static downloadAllExports(exported: ExportedData): void {
    const dateStart = exported.dateRange.start || 'all';
    const dateEnd = exported.dateRange.end || 'all';

    // Download each file separately
    Object.entries(exported.csvFiles).forEach(([filename, content]) => {
      const timestampedFilename = filename.replace('.csv', `_${dateStart}_to_${dateEnd}.csv`);
      this.downloadCSVData(timestampedFilename, content);
    });
  }

  /**
   * Download single CSV file
   */
  static downloadCSVData(filename: string, csvContent: string): void {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

}

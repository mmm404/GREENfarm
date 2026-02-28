import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Tool } from '@/types';

interface MaintenanceAlertProps {
  tool: Tool;
  powerConsumptionData?: Array<{ timestamp: Date; power: number }>;
  maintenanceThreshold?: number;
}

export const MaintenanceAlert: React.FC<MaintenanceAlertProps> = ({
  tool,
  powerConsumptionData = [],
  maintenanceThreshold = 500,
}) => {
  const calculateNeedsMaintenance = () => {
    if (powerConsumptionData.length < 5) return false;

    const recent = powerConsumptionData.slice(-5);
    const avgPower = recent.reduce((sum, log) => sum + log.power, 0) / recent.length;

    return avgPower > maintenanceThreshold;
  };

  const needsMaintenance = calculateNeedsMaintenance() || tool.maintenanceStatus === 'needs_maintenance';
  const isUnderMaintenance = tool.maintenanceStatus === 'under_maintenance';
  const isGood = tool.maintenanceStatus === 'good' && !needsMaintenance;

  const getAlertConfig = () => {
    if (isUnderMaintenance) {
      return {
        icon: AlertTriangle,
        title: 'Under Maintenance',
        description: 'This tool is currently under maintenance',
        bgColor: 'bg-purple-50',
        borderColor: 'border-purple-200',
        iconColor: 'text-purple-600',
        badgeColor: 'bg-purple-100 text-purple-800',
      };
    }

    if (needsMaintenance) {
      return {
        icon: AlertTriangle,
        title: 'Maintenance Required',
        description: 'Power consumption exceeded threshold. Schedule maintenance soon.',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-200',
        iconColor: 'text-orange-600',
        badgeColor: 'bg-orange-100 text-orange-800',
      };
    }

    return {
      icon: CheckCircle2,
      title: 'Good Condition',
      description: 'This tool is operating normally',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      iconColor: 'text-green-600',
      badgeColor: 'bg-green-100 text-green-800',
    };
  };

  const config = getAlertConfig();
  const IconComponent = config.icon;

  return (
    <Card className={`border ${config.borderColor}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconComponent className={`w-5 h-5 ${config.iconColor}`} />
          {tool.name}
        </CardTitle>
        <CardDescription>{tool.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className={`${config.bgColor} border ${config.borderColor} rounded-lg p-4`}>
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="font-semibold text-sm text-gray-900">{config.title}</p>
              <p className="text-sm text-gray-600 mt-1">{config.description}</p>
            </div>
            <span className={`${config.badgeColor} px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap`}>
              {config.title}
            </span>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-200">
            <div>
              <p className="text-xs text-gray-600">Last Maintenance</p>
              <p className="text-sm font-semibold">
                {tool.lastMaintenanceDate
                  ? new Date(tool.lastMaintenanceDate).toLocaleDateString()
                  : 'Never'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600">Power Rate</p>
              <p className="text-sm font-semibold">{tool.powerConsumptionRate} kW</p>
            </div>
          </div>

          {/* Action Message */}
          {(needsMaintenance || isUnderMaintenance) && (
            <div className="mt-4 p-3 bg-white rounded border border-gray-200">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">Action Required:</span> Contact maintenance team to schedule service.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

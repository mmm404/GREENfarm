import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import apiClient from '@/services/apiClient';
import { Farmer, Tool, Booking, Invoice } from '@/types';

// Hook for real-time billing calculation
export const useRealtimeBilling = (bookingId: number | string | null) => {
  const [powerConsumed, setPowerConsumed] = useState(0);
  const [areaCovered, setAreaCovered] = useState(0);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    if (!bookingId) return;

    const interval = setInterval(async () => {
      try {
        const response = await apiClient.getPowerConsumption(bookingId);
        // response may be { data: { data: {...} } } (old axios) or plain object
        const payload = response?.data?.data ?? response?.data ?? response;
        if (payload) {
          setPowerConsumed(payload.totalPowerConsumed || 0);
          setAreaCovered(payload.areaCovered || 0);
        }
      } catch (error) {
        console.error('Error fetching power consumption:', error);
      }
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, [bookingId]);

  return { powerConsumed, areaCovered, elapsedTime: Date.now() - startTime };
};

// Hook for farmers list
export const useFarmers = (page = 1, limit = 10) => {
  return useQuery({
    queryKey: ['farmers', page, limit],
    queryFn: async () => {
      const response = await apiClient.getFarmers(page, limit);
      return response; // already parsed JSON
    },
  });
};

// Hook for single farmer
export const useFarmer = (id: number | string) => {
  return useQuery({
    queryKey: ['farmer', id],
    queryFn: async () => {
      const response = await apiClient.getFarmerById(id);
      return response.data;
    },
    enabled: !!id,
  });
};

// Hook for adding/updating farmer
export const useAddFarmer = () => {
  return useMutation({
    mutationFn: (data: any) => apiClient.addFarmer(data),
  });
};

// Hook for tools list
export const useTools = (page = 1, limit = 10) => {
  return useQuery({
    queryKey: ['tools', page, limit],
    queryFn: async () => {
      const response = await apiClient.getTools(page, limit);
      return response;
    },
  });
};

// Hook for single tool
export const useTool = (id: number | string) => {
  return useQuery({
    queryKey: ['tool', id],
    queryFn: async () => {
      const response = await apiClient.getToolById(id);
      return response.data;
    },
    enabled: !!id,
  });
};

// Hook for bookings
export const useBookings = (page = 1, limit = 10, filters?: any) => {
  return useQuery({
    queryKey: ['bookings', page, limit, filters],
    queryFn: async () => {
      const response = await apiClient.getBookings(page, limit, filters);
      return response;
    },
  });
};

// Hook for farmer bookings
export const useFarmerBookings = (farmerId: number | string) => {
  return useQuery({
    queryKey: ['farmer-bookings', farmerId],
    queryFn: async () => {
      const response = await apiClient.getFarmerBookings(farmerId);
      return response;
    },
    enabled: !!farmerId,
  });
};

// Hook for invoices
export const useInvoices = (page = 1, limit = 10) => {
  return useQuery({
    queryKey: ['invoices', page, limit],
    queryFn: async () => {
      const response = await apiClient.getInvoices(page, limit);
      return response;
    },
  });
};

// Hook for GPS data
export const useGPSData = (bookingId: number | string | null) => {
  return useQuery({
    queryKey: ['gps-data', bookingId],
    queryFn: async () => {
      if (!bookingId) return [];
      const response = await apiClient.getGPSData(bookingId);
      return response;
    },
    enabled: !!bookingId,
    refetchInterval: 10000, // Refetch every 10 seconds
  });
};

// Hook for messages
export const useMessages = (page = 1, limit = 20) => {
  return useQuery({
    queryKey: ['messages', page, limit],
    queryFn: async () => {
      const response = await apiClient.getMessages(page, limit);
      return response;
    },
    refetchInterval: 5000, // Refetch every 5 seconds
  });
};

// Hook for sending message
export const useSendMessage = () => {
  return useMutation({
    mutationFn: ({ receiverId, message }: { receiverId: number; message: string }) =>
      apiClient.sendMessage(receiverId, message),
  });
};

// Hook for blacklist
export const useBlacklist = () => {
  return useQuery({
    queryKey: ['blacklist'],
    queryFn: async () => {
      const response = await apiClient.getBlacklist();
      return response;
    },
  });
};

// Hook for blacklisting a farmer
export const useBlacklistFarmer = () => {
  return useMutation({
    mutationFn: ({ farmerId, reason }: { farmerId: number | string; reason: string }) =>
      apiClient.blacklistFarmer(farmerId, reason),
  });
};

// Hook for active farmers
export const useActiveFarmers = () => {
  return useQuery({
    queryKey: ['active-farmers'],
    queryFn: async () => {
      const response = await apiClient.getFarmers(1, 1000);
      return (response.data || []).filter((f: Farmer) => f.status === 'active');
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
};

// Hook for audit logs (master admin only)
export const useAuditLogs = (page = 1, limit = 20, filters?: any) => {
  return useQuery({
    queryKey: ['audit-logs', page, limit, filters],
    queryFn: async () => {
      const response = await apiClient.getAuditLogs(page, limit, filters);
      return response;
    },
  });
};

// Hook for GPS data with power consumption
export const useGPSDataWithPower = (bookingId: number | string | null, limit = 1000) => {
  return useQuery({
    queryKey: ['gps-data-with-power', bookingId, limit],
    queryFn: async () => {
      if (!bookingId) return [];
      const response = await apiClient.getGPSDataWithPower(bookingId, limit);
      // payload may be nested depending on backend
      const payload = response?.data?.data ?? response?.data ?? response;
      return payload || [];
    },
    enabled: !!bookingId,
    refetchInterval: 10000, // Refetch every 10 seconds for live updates
  });
};

// Hook for sending combined GPS + power data (from firmware)
export const useSendGPSPowerData = () => {
  return useMutation({
    mutationFn: (data: any) => apiClient.sendCombinedGPSPowerData(data),
  });
};

// Hook for latest tool GPS position
export const useLatestToolGPS = (toolId: number | string | null) => {
  return useQuery({
    queryKey: ['latest-tool-gps', toolId],
    queryFn: async () => {
      if (!toolId) return null;
      const response = await apiClient.getLatestToolGPS(toolId);
      return response?.data?.data ?? response?.data ?? response;
    },
    enabled: !!toolId,
    refetchInterval: 5000, // Refetch every 5 seconds
  });
};

// Hook for deleting GPS record
export const useDeleteGPSRecord = () => {
  return useMutation({
    mutationFn: (id: number | string) => apiClient.deleteGPSRecord(id),
  });
};

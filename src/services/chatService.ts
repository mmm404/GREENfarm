// lightweight stub replacing socket.io-client to avoid dependency
// for full functionality, install socket.io-client or implement actual socket logic

// stub definitions
interface Socket {
  on: (event: string, callback: (...args: any[]) => void) => void;
  emit: (event: string, ...args: any[]) => void;
  disconnect: () => void;
  connected?: boolean;
}
const io = (url: string, opts?: any): Socket => ({
  on: () => {},
  emit: () => {},
  disconnect: () => {},
  connected: false,
});

import { ChatMessage } from '@/types';

export class ChatService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<Function>> = new Map();

  /**
   * Initialize WebSocket connection
   */
  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

        this.socket = io(socketUrl, {
          auth: {
            token,
          },
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5,
        });

        this.socket.on('connect', () => {
          console.log('Chat service connected');
          resolve();
        });

        this.socket.on('disconnect', () => {
          console.log('Chat service disconnected');
        });

        this.socket.on('error', (error) => {
          console.error('Chat service error:', error);
          reject(error);
        });

        // Listen to message events
        this.socket.on('message:new', (message: ChatMessage) => {
          this.emit('message:new', message);
        });

        this.socket.on('message:read', (messageId: number) => {
          this.emit('message:read', messageId);
        });

        this.socket.on('user:online', (userId: number) => {
          this.emit('user:online', userId);
        });

        this.socket.on('user:offline', (userId: number) => {
          this.emit('user:offline', userId);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Send a message via socket
   */
  sendMessage(receiverId: number, message: string): void {
    if (this.socket?.connected) {
      this.socket.emit('message:send', { receiverId, message });
    }
  }

  /**
   * Mark message as read
   */
  markAsRead(messageId: number): void {
    if (this.socket?.connected) {
      this.socket.emit('message:read', { messageId });
    }
  }

  /**
   * Subscribe to an event
   */
  on(event: string, callback: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(callback);
  }

  /**
   * Unsubscribe from an event
   */
  off(event: string, callback: Function): void {
    this.listeners.get(event)?.delete(callback);
  }

  /**
   * Emit local events
   */
  private emit(event: string, data: any): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach((handler) => handler(data));
    }
  }

  /**
   * Disconnect socket
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const chatService = new ChatService();

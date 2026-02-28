// minimal stub for zustand.create to avoid dependency
// in production, replace with actual zustand import
function create<T>(fn: (set: any, get: any, api: any) => T): () => T {
  let state: any;
  const setState = (partial: any) => {
    state = { ...state, ...partial };
  };
  state = fn(setState, () => state, {} as any);
  return () => state;
}
import { User, Farmer, Tool, Booking, ChatMessage } from '@/types';

interface AppState {
  // Auth state
  user: User | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;

  // Active status
  activeFarmers: Farmer[];
  setActiveFarmers: (farmers: Farmer[]) => void;

  // Messages
  messages: ChatMessage[];
  unreadCount: number;
  addMessage: (message: ChatMessage) => void;
  markMessageAsRead: (messageId: number) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  logout: () => set({ user: null, isAuthenticated: false }),

  activeFarmers: [],
  setActiveFarmers: (activeFarmers) => set({ activeFarmers }),

  messages: [],
  unreadCount: 0,
  addMessage: (message) =>
    set((state) => ({
      messages: [message, ...state.messages],
      unreadCount: state.unreadCount + (message.isRead ? 0 : 1),
    })),
  markMessageAsRead: (messageId) =>
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === messageId ? { ...msg, isRead: true } : msg
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
}));

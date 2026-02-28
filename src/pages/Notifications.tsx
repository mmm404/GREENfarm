import { useState } from 'react';
import { MessageSquare, Circle, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { mockMessages } from '@/data/mockData';
import { Message } from '@/types';

const Notifications = () => {
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [selected, setSelected] = useState<Message | null>(null);

  const handleSelect = (msg: Message) => {
    setSelected(msg);
    if (!msg.isRead) {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, isRead: true } : m))
      );
    }
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <DashboardLayout>
      <div className="mb-4 sm:mb-6">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">Notifications</h1>
        <p className="text-sm text-muted-foreground">
          {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Mobile: show list or detail */}
      <div className="block lg:hidden">
        {selected ? (
          <Card className="glass-card">
            <CardContent className="p-4">
              <Button variant="ghost" size="sm" onClick={() => setSelected(null)} className="mb-3 -ml-2">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-foreground">{selected.farmerName}</h3>
                <span className="text-xs text-muted-foreground">
                  {new Date(selected.timestamp).toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg bg-muted/30 p-4">
                <p className="text-sm text-foreground leading-relaxed">{selected.message}</p>
              </div>
              <p className="text-xs text-muted-foreground mt-3">Farmer ID: {selected.farmerId}</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4 text-primary" /> Messages
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 p-2">
              {messages.map((msg, i) => (
                <motion.button
                  key={msg.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => handleSelect(msg)}
                  className="flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="mt-1">
                    {!msg.isRead && <Circle className="h-2 w-2 fill-primary text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm truncate ${!msg.isRead ? 'font-semibold text-foreground' : 'text-foreground'}`}>
                      {msg.farmerName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{msg.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(msg.timestamp).toLocaleDateString()}</p>
                  </div>
                </motion.button>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Desktop: side-by-side */}
      <div className="hidden lg:grid grid-cols-3 gap-6">
        <div className="col-span-1">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4 text-primary" /> Messages
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 p-2">
              {messages.map((msg, i) => (
                <motion.button
                  key={msg.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => handleSelect(msg)}
                  className={`flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors ${
                    selected?.id === msg.id ? 'bg-primary/10' : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="mt-1">
                    {!msg.isRead && <Circle className="h-2 w-2 fill-primary text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm truncate ${!msg.isRead ? 'font-semibold text-foreground' : 'text-foreground'}`}>
                      {msg.farmerName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{msg.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(msg.timestamp).toLocaleDateString()}</p>
                  </div>
                </motion.button>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="col-span-2">
          <Card className="glass-card h-full">
            <CardContent className="flex h-full items-center justify-center p-8">
              {selected ? (
                <div className="w-full space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-foreground">{selected.farmerName}</h3>
                    <span className="text-xs text-muted-foreground">{new Date(selected.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="rounded-lg bg-muted/30 p-4">
                    <p className="text-sm text-foreground leading-relaxed">{selected.message}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Farmer ID: {selected.farmerId}</p>
                </div>
              ) : (
                <p className="text-muted-foreground">Select a message to view details</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Notifications;

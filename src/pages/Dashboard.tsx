import { useNavigate } from 'react-router-dom';
import { Tractor, Wrench, Settings, Bell } from 'lucide-react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { mockFarmers, mockTools, mockMessages } from '@/data/mockData';
import tillerBg from '@/assets/tiller-bg.jpg';

const cards = [
  { path: '/farmers', icon: Tractor, label: 'Farmers', desc: 'Manage registered farmers' },
  { path: '/tools', icon: Wrench, label: 'Tools', desc: 'Manage tiller inventory' },
  { path: '/options', icon: Settings, label: 'Options', desc: 'Settings & blacklist' },
  { path: '/notifications', icon: Bell, label: 'Notifications', desc: 'Farmer messages' },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const activeFarmers = mockFarmers.filter((f) => f.isActive && !f.isBlacklisted).length;
  const availableTools = mockTools.filter((t) => t.status === 'available').length;
  const unreadMessages = mockMessages.filter((m) => !m.isRead).length;

  return (
    <DashboardLayout>
      {/* Hero */}
      <div className="relative mb-8 overflow-hidden rounded-2xl">
        <div
          className="h-56 bg-cover bg-center"
          style={{ backgroundImage: `url(${tillerBg})` }}
        />
        <div className="absolute inset-0 gradient-green opacity-70" />
        <div className="absolute inset-0 flex flex-col justify-center px-8">
          <h2 className="text-3xl font-extrabold text-primary-foreground">Welcome to KILIKAWI</h2>
          <p className="mt-1 text-primary-foreground/80">Agricultural Tool Management Dashboard</p>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Active Farmers</p>
          <p className="text-3xl font-bold text-primary">{activeFarmers}</p>
        </div>
        <div className="glass-card rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Available Tools</p>
          <p className="text-3xl font-bold text-primary">{availableTools}</p>
        </div>
        <div className="glass-card rounded-xl p-5">
          <p className="text-sm text-muted-foreground">Unread Messages</p>
          <p className="text-3xl font-bold text-warning">{unreadMessages}</p>
        </div>
      </div>

      {/* Navigation Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card, i) => (
          <motion.button
            key={card.path}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => navigate(card.path)}
            className="glass-card group flex flex-col items-center gap-3 rounded-xl p-8 transition-all hover:shadow-xl hover:scale-[1.02]"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <card.icon className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">{card.label}</h3>
            <p className="text-sm text-muted-foreground">{card.desc}</p>
          </motion.button>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;

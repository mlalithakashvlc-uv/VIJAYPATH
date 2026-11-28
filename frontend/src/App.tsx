import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ParticipantLoginPage } from './pages/ParticipantLoginPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ParticipantDashboard } from './pages/participant/ParticipantDashboard';
import { AshokaEmblem, EmblemWatermark } from './components/AshokaEmblem';
import { Loader2 } from 'lucide-react';

const MainApp: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'admin' | 'participant' | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-amber-100 relative z-10 space-y-4">
        <AshokaEmblem className="w-20 h-20 animate-pulse" />
        <div className="flex items-center space-x-3">
          <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
          <span className="text-sm font-semibold tracking-wider font-royal text-amber-200">
            Initializing UPSC Sovereign Examination Portal...
          </span>
        </div>
      </div>
    );
  }

  // If user is authenticated, route directly by role
  if (isAuthenticated && user) {
    if (user.role === 'admin') {
      return <AdminDashboard />;
    }
    return <ParticipantDashboard />;
  }

  // Not authenticated: Route between landing page and dedicated login pages
  if (selectedRole === 'admin') {
    return (
      <AdminLoginPage
        onBack={() => setSelectedRole(null)}
        onSuccess={() => setSelectedRole(null)}
      />
    );
  }

  if (selectedRole === 'participant') {
    return (
      <ParticipantLoginPage
        onBack={() => setSelectedRole(null)}
        onSuccess={() => setSelectedRole(null)}
      />
    );
  }

  return <LandingPage onSelectRole={(role) => setSelectedRole(role)} />;
};

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen royal-canvas text-slate-100 relative overflow-x-hidden">
        {/* Global Indian National Emblem Watermark */}
        <EmblemWatermark />
        {/* Main Interactive Content Layer */}
        <div className="relative z-10 min-h-screen flex flex-col">
          <MainApp />
        </div>
      </div>
    </AuthProvider>
  );
}

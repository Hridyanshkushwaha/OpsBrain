import { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import {
  LayoutDashboard, MessageSquare, Network, Wrench, Shield, AlertTriangle,
  FileText, Brain, Users, Sliders, Layout, LogOut,
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Copilot from './pages/Copilot';
import KnowledgeGraph from './pages/KnowledgeGraph';
import Maintenance from './pages/Maintenance';
import Compliance from './pages/Compliance';
import LessonsLearned from './pages/LessonsLearned';
import Documents from './pages/Documents';
import Login from './pages/Login';
import AssetExplorer from './pages/AssetExplorer';
import Settings from './pages/Settings';
import UserManagement from './pages/UserManagement';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/copilot', icon: MessageSquare, label: 'Expert Copilot' },
  { to: '/knowledge-graph', icon: Network, label: 'Knowledge Graph' },
  { to: '/asset-explorer', icon: Layout, label: 'Asset Explorer' },
  { to: '/maintenance', icon: Wrench, label: 'Maintenance RCA' },
  { to: '/compliance', icon: Shield, label: 'Compliance' },
  { to: '/lessons', icon: AlertTriangle, label: 'Lessons Learned' },
  { to: '/documents', icon: FileText, label: 'Documents' },
  { to: '/users', icon: Users, label: 'User Registry' },
  { to: '/settings', icon: Sliders, label: 'Settings' },
];

function Sidebar({ user, onLogout }) {
  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen fixed left-0 top-0 z-50">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-industrial-500 to-industrial-700 rounded-xl flex items-center justify-center shadow-md shadow-industrial-500/20">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight bg-gradient-to-r from-slate-100 to-industrial-300 bg-clip-text text-transparent">OpsBrain</h1>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Unified Asset Brain</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-industrial-600/20 text-industrial-300 border border-industrial-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      
      {/* Logged in User Card */}
      {user && (
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-200 truncate">{user.role}</p>
              <p className="text-[10px] text-slate-500 font-semibold truncate">u/{user.username}</p>
            </div>
            <button 
              onClick={onLogout} 
              title="Sign Out" 
              className="p-1.5 hover:bg-slate-800 text-slate-500 hover:text-slate-300 rounded-lg transition-colors border border-slate-800/40 hover:border-slate-700/60"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      
      <div className="p-3 border-t border-slate-800 text-center">
        <p className="text-[10px] text-slate-600">v1.0 — Production Release</p>
      </div>
    </aside>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-slate-950 text-slate-100">
        <Sidebar user={user} onLogout={handleLogout} />
        <main className="flex-1 ml-64 p-8 overflow-auto min-h-screen">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/copilot" element={<Copilot />} />
            <Route path="/knowledge-graph" element={<KnowledgeGraph />} />
            <Route path="/asset-explorer" element={<AssetExplorer />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/compliance" element={<Compliance />} />
            <Route path="/lessons" element={<LessonsLearned />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/users" element={<UserManagement />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

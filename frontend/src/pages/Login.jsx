import { useState } from 'react';
import { Brain, ShieldAlert, KeyRound, ArrowRight } from 'lucide-react';

export default function Login({ onLogin }) {
  const [role, setRole] = useState('Plant Engineer');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('opsbrain2026');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username.trim() && password === 'opsbrain2026') {
      const user = { username, role, loginTime: new Date().toISOString() };
      localStorage.setItem('currentUser', JSON.stringify(user));
      onLogin(user);
    } else {
      setError('Invalid credentials. (Hint: Use password "opsbrain2026")');
    }
  };

  const handleQuickLogin = (selectedRole) => {
    setRole(selectedRole);
    setUsername(selectedRole.toLowerCase().replace(' ', '_'));
    const user = { username: selectedRole.toLowerCase().replace(' ', '_'), role: selectedRole, loginTime: new Date().toISOString() };
    localStorage.setItem('currentUser', JSON.stringify(user));
    onLogin(user);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background glowing shapes */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-industrial-600/10 rounded-full blur-3xl animate-pulse-subtle" />
      <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl animate-pulse-subtle" />
      
      <div className="w-full max-w-md animate-slide-up z-10">
        <div className="flex items-center gap-3 justify-center mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-industrial-500 to-industrial-700 rounded-2xl flex items-center justify-center shadow-lg shadow-industrial-500/30">
            <Brain className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-3xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-industrial-300 bg-clip-text text-transparent">OpsBrain</h1>
            <p className="text-xs font-semibold text-industrial-400 tracking-widest uppercase">Asset & Operations Brain</p>
          </div>
        </div>

        <div className="glass-panel border-slate-800/80 p-8 shadow-2xl">
          <h2 className="text-2xl font-bold text-slate-100 mb-2">Welcome Back</h2>
          <p className="text-sm text-slate-400 mb-6">Access your unified industrial knowledge base.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Select Operational Role</label>
              <select 
                value={role} 
                onChange={(e) => setRole(e.target.value)} 
                className="input-field bg-slate-950/80 border-slate-800/80 text-sm focus:ring-industrial-500"
              >
                <option value="Plant Engineer">Plant Engineer</option>
                <option value="Maintenance Engineer">Maintenance Engineer</option>
                <option value="Quality Engineer">Quality Engineer</option>
                <option value="Safety Officer">Safety Officer</option>
                <option value="Plant Manager">Plant Manager</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Username</label>
              <input 
                type="text" 
                value={username} 
                onChange={(e) => setUsername(e.target.value)}
                className="input-field bg-slate-950/80 border-slate-800/80 text-sm" 
                required 
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Access Password</label>
              <div className="relative">
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field bg-slate-950/80 border-slate-800/80 text-sm pr-10" 
                  required 
                />
                <KeyRound className="w-4 h-4 text-slate-500 absolute right-3.5 top-3.5" />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn-primary w-full py-3 flex items-center justify-center gap-2 mt-2">
              <span>Sign In to Platform</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-slate-900/60 px-2 text-slate-500">Quick Access Roles</span></div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {['Plant Engineer', 'Maintenance Engineer', 'Safety Officer', 'Plant Manager'].map((quickRole) => (
              <button 
                key={quickRole}
                type="button" 
                onClick={() => handleQuickLogin(quickRole)}
                className="text-xs bg-slate-900/40 hover:bg-slate-800/50 border border-slate-800/60 hover:border-slate-700/60 text-slate-300 py-2 px-3 rounded-lg transition-all duration-300 font-medium"
              >
                {quickRole}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 mt-8">
          OpsBrain v1.0 — Production Demonstration Environment.<br/>Password is prefilled for your convenience.
        </p>
      </div>
    </div>
  );
}

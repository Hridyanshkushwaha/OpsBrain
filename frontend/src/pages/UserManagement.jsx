import { useState } from 'react';
import { Users, UserPlus, Shield, Activity, Calendar } from 'lucide-react';

const INITIAL_USERS = [
  { id: 1, name: 'John Doe', username: 'j_doe', role: 'Plant Engineer', dept: 'Operations', status: 'Active', email: 'j.doe@refinery.com' },
  { id: 2, name: 'Sarah Smith', username: 's_smith', role: 'Safety Officer', dept: 'HSE', status: 'Active', email: 's.smith@refinery.com' },
  { id: 3, name: 'Robert Cooper', username: 'r_cooper', role: 'Maintenance Lead', dept: 'Maintenance', status: 'Active', email: 'r.cooper@refinery.com' },
  { id: 4, name: 'Alice Johnson', username: 'a_johnson', role: 'Quality Engineer', dept: 'Quality Assurance', status: 'Active', email: 'a.johnson@refinery.com' },
  { id: 5, name: 'Marcus Vance', username: 'm_vance', role: 'Plant Manager', dept: 'Executive', status: 'Active', email: 'm.vance@refinery.com' },
];

const INITIAL_LOGS = [
  { id: 101, user: 'Robert Cooper', action: 'Uploaded Maintenance Record', details: 'WO-2024-1847_P-101_Maintenance.txt', date: '2026-07-22 15:42' },
  { id: 102, user: 'Sarah Smith', action: 'Viewed Safety Procedure', details: 'SOP-SAF-1102_Hot_Work.txt', date: '2026-07-22 14:15' },
  { id: 103, user: 'John Doe', action: 'Queried Copilot RAG', details: 'Query: "What is normal operating pressure for P-101?"', date: '2026-07-22 11:30' },
  { id: 104, user: 'Alice Johnson', action: 'Ran Compliance Audit', details: 'Regulation: OISD-117 Test checklist', date: '2026-07-22 09:12' },
];

export default function UserManagement() {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [logs] = useState(INITIAL_LOGS);
  const [name, setName] = useState('');
  const [role, setRole] = useState('Plant Engineer');
  const [dept, setDept] = useState('Operations');
  const [email, setEmail] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const handleAddUser = (e) => {
    e.preventDefault();
    if (!name || !email) return;
    const username = name.toLowerCase().replace(' ', '_');
    const newUser = {
      id: users.length + 1,
      name,
      username,
      role,
      dept,
      status: 'Active',
      email,
    };
    setUsers([...users, newUser]);
    setName('');
    setEmail('');
    setShowAddForm(false);
  };

  const getStatusColor = (status) => {
    return status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700/50';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-industrial-400" /> User & Permission Management
          </h2>
          <p className="text-slate-400 mt-1">Manage personnel registry, roles, departments, and track audit logs</p>
        </div>

        <button 
          onClick={() => setShowAddForm(!showAddForm)} 
          className="btn-primary flex items-center gap-2 text-sm font-semibold self-start"
        >
          <UserPlus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      {showAddForm && (
        <div className="glass-panel border-slate-800/80 animate-slide-up">
          <h3 className="text-lg font-bold text-slate-100 mb-4">Register New Employee</h3>
          <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Full Name</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                className="input-field py-2 text-sm" 
                placeholder="e.g. Frank Miller" 
                required 
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Email Address</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="input-field py-2 text-sm" 
                placeholder="e.g. f.miller@refinery.com" 
                required 
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Operational Role</label>
              <select 
                value={role} 
                onChange={(e) => setRole(e.target.value)} 
                className="input-field py-2 text-sm"
              >
                <option value="Plant Engineer">Plant Engineer</option>
                <option value="Maintenance Engineer">Maintenance Engineer</option>
                <option value="Quality Engineer">Quality Engineer</option>
                <option value="Safety Officer">Safety Officer</option>
                <option value="Plant Manager">Plant Manager</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Department</label>
              <select 
                value={dept} 
                onChange={(e) => setDept(e.target.value)} 
                className="input-field py-2 text-sm"
              >
                <option value="Operations">Operations</option>
                <option value="Maintenance">Maintenance</option>
                <option value="HSE">HSE</option>
                <option value="Quality Assurance">Quality Assurance</option>
                <option value="Executive">Executive</option>
              </select>
            </div>
            <div className="lg:col-span-4 flex justify-end gap-3 mt-4 border-t border-slate-800 pt-4">
              <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary py-2">Cancel</button>
              <button type="submit" className="btn-primary py-2 px-6">Save Registry</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User list */}
        <div className="lg:col-span-2 glass-panel border-slate-800/80 p-0 overflow-hidden">
          <div className="p-6 border-b border-slate-800">
            <h3 className="font-bold text-slate-100 flex items-center gap-2">
              <Shield className="w-5 h-5 text-industrial-400" /> Active Platform Personnel
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/20 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                  <th className="p-4 pl-6">Name</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Operational Role</th>
                  <th className="p-4 pr-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-900/20 transition-all duration-300">
                    <td className="p-4 pl-6">
                      <p className="font-bold text-slate-200">{u.name}</p>
                      <p className="text-xs text-slate-500 font-semibold mono">u/{u.username}</p>
                    </td>
                    <td className="p-4 text-slate-300 font-medium">{u.dept}</td>
                    <td className="p-4 text-slate-300 font-medium">{u.role}</td>
                    <td className="p-4 pr-6">
                      <span className={`badge border text-[10px] ${getStatusColor(u.status)}`}>{u.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit trail logs */}
        <div className="glass-panel border-slate-800/80">
          <h3 className="font-bold text-slate-100 mb-6 flex items-center gap-2 border-b border-slate-800 pb-3">
            <Activity className="w-5 h-5 text-industrial-400" /> Security Audit Log
          </h3>
          <div className="space-y-4">
            {logs.map((log) => (
              <div key={log.id} className="p-3 bg-slate-950/20 border border-slate-800/50 rounded-xl hover:border-slate-700/60 transition-all duration-300">
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-semibold mb-1">
                  <span className="mono flex items-center gap-1"><Calendar className="w-3 h-3" /> {log.date}</span>
                  <span>ID: {log.id}</span>
                </div>
                <p className="text-xs text-slate-300 font-bold">{log.user}</p>
                <p className="text-xs text-slate-400 mt-1">{log.action}</p>
                <p className="text-[10px] text-slate-500 font-semibold mono mt-1 select-all">{log.details}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

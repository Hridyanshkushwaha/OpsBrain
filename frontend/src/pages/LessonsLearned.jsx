import { useEffect, useState } from 'react';
import { AlertTriangle, TrendingUp, Eye, Zap, CheckCircle2, ShieldAlert, Cpu } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { fetchLessonsPatterns, fetchLessonsTrends } from '../api';

const MOCK_TREND_DATA = [
  { month: 'Jan', failures: 4 },
  { month: 'Feb', failures: 3 },
  { month: 'Mar', failures: 6 },
  { month: 'Apr', failures: 8 },
  { month: 'May', failures: 5 },
  { month: 'Jun', failures: 9 },
  { month: 'Jul', failures: 2 },
];

const INITIAL_CAPAS = [
  { id: 1, action: 'LOTO audit for Shift C personnel', asset: 'Plant-wide', status: 'Completed', owner: 'S. Smith' },
  { id: 2, action: 'Install redundant LSHH-401 sensor on Tank T-401', asset: 'T-401', status: 'Pending', owner: 'J. Doe' },
  { id: 3, action: 'Flushing and lubrication replacement schedules', asset: 'P-101', status: 'Pending', owner: 'R. Cooper' },
  { id: 4, action: 'Verify cathodic protection survey documentation', asset: 'HX-305', status: 'Completed', owner: 'A. Johnson' },
];

export default function LessonsLearned() {
  const [patterns, setPatterns] = useState([]);
  const [trends, setTrends] = useState(null);
  const [capas, setCapas] = useState(INITIAL_CAPAS);

  useEffect(() => {
    fetchLessonsPatterns().then(setPatterns);
    fetchLessonsTrends().then(setTrends);
  }, []);

  const severityColor = (s) => ({
    critical: 'border-rose-500/20 bg-rose-500/5 hover:border-rose-500/35 glow-rose',
    high: 'border-amber-500/20 bg-amber-500/5 hover:border-amber-500/35 glow-amber',
    medium: 'border-industrial-500/20 bg-industrial-500/5 hover:border-industrial-550/35 glow-blue',
  }[s] || 'border-slate-800');

  const toggleCapa = (id) => {
    setCapas(prev => prev.map(c => c.id === id ? { ...c, status: c.status === 'Completed' ? 'Pending' : 'Completed' } : c));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <AlertTriangle className="w-6 h-6 text-amber-400 animate-pulse" /> Lessons Learned & Failure Intelligence
        </h2>
        <p className="text-slate-400 mt-1">Systemic pattern detection across incident reports and work orders to prevent failures</p>
      </div>

      {trends && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card text-center glow-blue">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Failure Patterns Mapped</p>
            <p className="text-3xl font-extrabold mt-2 text-industrial-455 text-industrial-400">{trends.total_patterns_identified}</p>
          </div>
          <div className="card text-center glow-rose">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Critical Safety Warnings</p>
            <p className="text-3xl font-extrabold mt-2 text-rose-400">{trends.critical_warnings}</p>
          </div>
          <div className="card text-center glow-amber">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Shift Action Items</p>
            <p className="text-3xl font-extrabold mt-2 text-amber-400">{capas.filter(c => c.status === 'Pending').length} Pending</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Incident Trend Graph */}
        <div className="lg:col-span-2 glass-panel border-slate-800/80">
          <h3 className="font-bold text-slate-100 text-sm mb-4 uppercase tracking-wider text-slate-400 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-industrial-400" /> Incident Frequency Trend (6 Months)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={MOCK_TREND_DATA}>
              <defs>
                <linearGradient id="colorFailures" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0c8ce9" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#0c8ce9" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="#475569" fontSize={11} tickLine={false} />
              <YAxis stroke="#475569" fontSize={11} tickLine={false} />
              <Tooltip contentStyle={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: 12, fontSize: 11 }} />
              <Area type="monotone" dataKey="failures" stroke="#0c8ce9" strokeWidth={2} fillOpacity={1} fill="url(#colorFailures)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Interactive CAPA list */}
        <div className="glass-panel border-slate-800/80">
          <h3 className="font-bold text-slate-100 text-sm mb-4 uppercase tracking-wider text-slate-400 flex items-center gap-1.5"><CheckCircle2 className="w-4.5 h-4.5 text-emerald-450 text-emerald-400" /> CAPA Action Items</h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {capas.map((capa) => (
              <label 
                key={capa.id} 
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all duration-300 text-xs font-semibold ${capa.status === 'Completed' ? 'bg-emerald-950/10 border-emerald-500/20 text-slate-500 line-through' : 'bg-slate-950/20 border-slate-850 hover:border-slate-800 text-slate-300'}`}
              >
                <input 
                  type="checkbox" 
                  checked={capa.status === 'Completed'} 
                  onChange={() => toggleCapa(capa.id)}
                  className="rounded border-slate-800 text-emerald-600 focus:ring-emerald-500 bg-slate-950 w-4 h-4 mt-0.5"
                />
                <div className="min-w-0">
                  <p className="truncate leading-snug">{capa.action}</p>
                  <p className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider mt-1">{capa.asset} · Owner: {capa.owner}</p>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-slate-100 text-lg flex items-center gap-1.5"><ShieldAlert className="w-5 h-5 text-amber-400" /> Active Systemic Warnings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {patterns.map((p, i) => (
            <div key={i} className={`card border ${severityColor(p.severity)}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-4 h-4 text-amber-450 text-amber-400" />
                    <span className="font-bold text-slate-200 capitalize text-sm">{p.pattern}</span>
                    <span className="badge bg-slate-950 border border-slate-800 text-slate-400 text-[9px]">{p.frequency}</span>
                  </div>
                  <p className="text-xs text-slate-350 leading-relaxed font-semibold">{p.warning}</p>
                  <p className="text-[10px] text-slate-500 font-semibold mt-3"><strong>Core Root Cause:</strong> {p.root_cause}</p>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1 mono">Affected Assets: {p.affected_equipment?.join(', ')}</p>
                </div>
                <span className={`badge border text-[9px] font-bold flex-shrink-0 ${p.severity === 'critical' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                  {p.severity}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {trends?.related_entities?.length > 0 && (
        <div className="glass-panel border-slate-800/80">
          <h3 className="font-bold text-slate-100 text-sm mb-4 uppercase tracking-wider text-slate-400 flex items-center gap-2"><Eye className="w-4 h-4 text-slate-400" /> Related Knowledge Entities</h3>
          <div className="flex flex-wrap gap-2">
            {trends.related_entities.map((e, i) => (
              <span key={i} className="badge bg-slate-950 border border-slate-800 text-slate-400 text-[10px] font-semibold">{e}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

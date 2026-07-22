import { useEffect, useState } from 'react';
import { FileText, Network, Zap, Shield, Clock, TrendingUp, AlertTriangle, ArrowRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { fetchDashboard, fetchLessonsTrends } from '../api';
import { useNavigate } from 'react-router-dom';

const COLORS = ['#0c8ce9', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];

const ASSET_STATUSES = [
  { tag: 'P-101', name: 'Centrifugal Pump', status: 'Operational', health: 92, crit: 'High' },
  { tag: 'COMP-201', name: 'Air Compressor', status: 'Warning', health: 68, crit: 'Critical' },
  { tag: 'HX-305', name: 'Heat Exchanger', status: 'Operational', health: 85, crit: 'Medium' },
  { tag: 'T-401', name: 'Ammonia Tank', status: 'Operational', health: 95, crit: 'Critical' },
];

function StatCard({ icon: Icon, label, value, sub, color = 'blue' }) {
  const glows = {
    blue: 'glow-blue',
    emerald: 'glow-emerald',
    amber: 'glow-amber',
    rose: 'glow-rose',
  };
  const iconColors = {
    blue: 'text-industrial-400',
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
    rose: 'text-rose-400',
  };
  
  return (
    <div className={`card ${glows[color]} border border-slate-800/80 bg-slate-900/30 flex flex-col justify-between hover:-translate-y-1 transition-all duration-300`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">{label}</p>
          <p className="text-3xl font-extrabold mt-2 text-slate-100">{value}</p>
        </div>
        <div className="p-2.5 bg-slate-950/60 rounded-xl border border-slate-800/80 shadow-inner">
          <Icon className={`w-5 h-5 ${iconColors[color]}`} />
        </div>
      </div>
      {sub && <p className="text-xs text-slate-400 mt-4 font-semibold">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboard().then(setStats);
    fetchLessonsTrends().then(setTrends);
  }, []);

  if (!stats) return <div className="text-slate-400 p-8 flex items-center justify-center min-h-[50vh]"><Zap className="w-6 h-6 animate-spin text-industrial-400 mr-2" /> Loading OpsBrain Dashboard...</div>;

  const docTypeData = (stats.recent_uploads || []).reduce((acc, doc) => {
    const type = doc.doc_type?.replace(/_/g, ' ') || 'unknown';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(docTypeData).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Operations Dashboard</h2>
          <p className="text-slate-400 mt-1">Real-time status of your unified asset knowledge systems</p>
        </div>
        <div className="text-xs text-slate-500 font-semibold uppercase tracking-wider mono bg-slate-900/60 border border-slate-800 py-1.5 px-3 rounded-lg">
          Sync Status: <span className="text-emerald-400 font-bold">ONLINE</span>
        </div>
      </div>

      {/* Primary KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FileText} label="Documents Ingested" value={stats.total_documents} sub="Across all local repositories" color="blue" />
        <StatCard icon={Network} label="Knowledge Entities" value={stats.total_entities} sub={`${stats.graph_nodes} nodes, ${stats.graph_edges} relationships`} color="emerald" />
        <StatCard icon={Zap} label="Avg Retrieval Time" value={`${Math.round(stats.avg_query_time_ms || 0)}ms`} sub="Sub-second semantic latency" color="amber" />
        <StatCard icon={Shield} label="Compliance Health" value={`${stats.compliance_score}%`} sub="Verified regulatory evidence" color="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Plant Assets Health Status check */}
        <div className="lg:col-span-2 glass-panel border-slate-800/80">
          <h3 className="font-bold text-slate-100 text-lg mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-industrial-400" /> Active Asset Health Tracker
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ASSET_STATUSES.map((asset) => (
              <div 
                key={asset.tag}
                onClick={() => navigate(`/asset-explorer?tag=${asset.tag}`)}
                className="p-4 bg-slate-950/20 border border-slate-800/50 hover:border-industrial-500/30 rounded-xl cursor-pointer hover:bg-slate-900/20 transition-all duration-300 flex items-center justify-between group"
              >
                <div>
                  <span className="text-[10px] text-industrial-400 font-bold uppercase tracking-wider mono">{asset.tag}</span>
                  <h4 className="font-bold text-slate-200 text-sm mt-0.5">{asset.name}</h4>
                  <p className="text-xs text-slate-500 mt-1">Crit: {asset.crit} · {asset.status}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-sm font-extrabold ${asset.health > 80 ? 'text-emerald-400' : 'text-amber-400'}`}>{asset.health}%</span>
                  <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${asset.health > 80 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${asset.health}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Circular Compliance Speedometer */}
        <div className="glass-panel border-slate-800/80 flex flex-col justify-between items-center text-center">
          <h3 className="font-bold text-slate-100 text-sm self-start mb-2 uppercase tracking-wider text-slate-400">Compliance score</h3>
          
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-slate-950" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              <path 
                className="text-industrial-500" 
                strokeDasharray={`${stats.compliance_score}, 100`} 
                strokeWidth="3" 
                strokeLinecap="round" 
                stroke="currentColor" 
                fill="none" 
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" 
              />
            </svg>
            <div className="absolute">
              <p className="text-3xl font-extrabold text-slate-100">{stats.compliance_score}%</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Overall Code</p>
            </div>
          </div>

          <div className="w-full border-t border-slate-800/60 pt-3 mt-2">
            <button onClick={() => navigate('/compliance')} className="text-xs text-industrial-400 hover:text-industrial-300 font-semibold flex items-center gap-1 justify-center w-full group">
              Audit Compliance Dashboard <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Document Types Chart */}
        <div className="glass-panel border-slate-800/80">
          <h3 className="font-bold text-slate-100 text-sm mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-industrial-400" /> Document Distribution
          </h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} labelLine={false} label={({ name }) => name.slice(0, 15)}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-slate-500 text-sm p-4 text-center">No documents ingested in index store.</p>
          )}
        </div>

        {/* Proactive Warnings */}
        {trends && (
          <div className="glass-panel border-slate-800/80">
            <h3 className="font-bold text-slate-100 text-sm mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400 animate-pulse" /> Urgent Failure Warnings
            </h3>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {(trends.patterns || []).slice(0, 3).map((p, i) => (
                <div key={i} className="bg-slate-950/20 rounded-xl p-3 border border-slate-800/60 hover:border-slate-700/60 transition-all duration-300">
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`badge text-[9px] border px-2 py-0.5 ${p.severity === 'critical' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                        {p.severity}
                      </span>
                      <span className="text-xs font-bold text-slate-200 capitalize">{p.pattern}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1.5">{p.warning}</p>
                  <p className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase mt-2 mono">Affected Tag: {p.affected_equipment?.join(', ')}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Ingested Documents */}
      <div className="glass-panel border-slate-800/80">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
          <h3 className="font-bold text-slate-100 text-lg">Recent Document Ingestions</h3>
          <button onClick={() => navigate('/documents')} className="text-xs text-industrial-400 hover:text-industrial-300 font-semibold flex items-center gap-1 group">
            Open Document Hub <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
        <div className="space-y-2">
          {(stats.recent_uploads || []).map((doc) => (
            <div key={doc.id} className="flex items-center justify-between py-2.5 px-3 rounded-xl border border-slate-800/40 bg-slate-950/10 hover:border-slate-700/40 hover:bg-slate-900/20 transition-all duration-300">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-4 h-4 text-industrial-400 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-200 truncate">{doc.filename}</p>
                  <p className="text-xs text-slate-500 truncate">{doc.department} · {doc.entity_count} extracted entities</p>
                </div>
              </div>
              <span className="badge bg-slate-900 border border-slate-800 text-slate-400 text-[10px] flex-shrink-0">{doc.page_count} pages</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

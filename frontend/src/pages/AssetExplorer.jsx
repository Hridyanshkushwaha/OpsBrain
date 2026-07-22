import { useState, useEffect } from 'react';
import { Search, Wrench, ShieldCheck, AlertTriangle, FileText, Activity, Layout } from 'lucide-react';
import { analyzeMaintenance } from '../api';

const ASSET_DEFAULTS = {
  'P-101': {
    name: 'Centrifugal Feed Water Pump',
    status: 'Operational',
    health: 92,
    area: 'Pump Station Shed B',
    criticality: 'High',
    parameters: [
      { name: 'Suction Pressure', value: '4.2 bar', limit: '3.0 - 5.5 bar', status: 'normal' },
      { name: 'Discharge Pressure', value: '5.4 bar', limit: '5.0 - 6.0 bar', status: 'normal' },
      { name: 'Motor Current', value: '58 A', limit: 'max 65 A', status: 'normal' },
      { name: 'Bearing Temp', value: '42.5 °C', limit: 'max 75 °C', status: 'normal' },
    ],
    timeline: [
      { date: '2024-05-12', type: 'maintenance', title: 'Bearing Replaced', desc: 'SKF 6312 bearing replaced due to contamination. Work Order WO-2024-1847.', icon: Wrench, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
      { date: '2024-03-10', type: 'safety', title: 'Hot Work Permit Audit', desc: 'Gas clearance tests completed. LEL < 1% verified.', icon: ShieldCheck, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
      { date: '2023-11-05', type: 'incident', title: 'Seal Leaking reported', desc: 'Repacked gland seal and tightened casing bolts.', icon: AlertTriangle, color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
    ],
  },
  'COMP-201': {
    name: 'Reciprocating Air Compressor',
    status: 'Warning',
    health: 68,
    area: 'Compressor Station C-12',
    criticality: 'Critical',
    parameters: [
      { name: 'Discharge Pressure', value: '32.5 bar', limit: '28.0 - 35.0 bar', status: 'normal' },
      { name: 'Discharge Temp', value: '92.5 °C', limit: 'max 95 °C', status: 'warning' },
      { name: 'Vibration Velocity', value: '5.2 mm/s', limit: 'max 4.5 mm/s', status: 'critical' },
    ],
    timeline: [
      { date: '2024-06-15', type: 'maintenance', title: 'Oil analysis completed', desc: 'Iron particulate count slightly elevated. Schedule oil change.', icon: Wrench, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
      { date: '2024-04-18', type: 'maintenance', title: 'Valve Plate replaced', desc: 'Replaced cracked intake valve. Work Order WO-2024-2103.', icon: Wrench, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
    ],
  },
  'HX-305': {
    name: 'Shell & Tube Heat Exchanger',
    status: 'Operational',
    health: 85,
    area: 'Refinery Unit 2',
    criticality: 'Medium',
    parameters: [
      { name: 'Process Side In', value: '112.4 °C', limit: '100 - 130 °C', status: 'normal' },
      { name: 'Process Side Out', value: '45.8 °C', limit: '40 - 50 °C', status: 'normal' },
      { name: 'Fouling Factor', value: '0.00045', limit: 'max 0.0006', status: 'warning' },
    ],
    timeline: [
      { date: '2024-05-18', type: 'maintenance', title: 'Eddy current testing', desc: 'Tube wall thickness within safe margins.', icon: ShieldCheck, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
      { date: '2024-02-14', type: 'maintenance', title: 'High Pressure Flush', desc: 'Tubes descaled using chemical solution.', icon: Wrench, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
    ],
  },
  'T-401': {
    name: 'Ammonia Feed Storage Tank',
    status: 'Operational',
    health: 95,
    area: 'Ammonia Storage Bay',
    criticality: 'Critical',
    parameters: [
      { name: 'Tank Level', value: '62.4 %', limit: '10 - 85 %', status: 'normal' },
      { name: 'Vapor Pressure', value: '1.2 bar', limit: 'max 2.0 bar', status: 'normal' },
    ],
    timeline: [
      { date: '2024-01-20', type: 'incident', title: 'Level Gauge Near-Miss', desc: 'Float mechanism stuck at 45%. Visual check prevented overflow. Sensor replaced.', icon: AlertTriangle, color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
      { date: '2023-09-12', type: 'safety', title: 'PESO Inspection', desc: 'Hydrostatic test certificate renewed for 12 months.', icon: ShieldCheck, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    ],
  }
};

export default function AssetExplorer() {
  const [searchTerm, setSearchTerm] = useState('P-101');
  const [selectedAsset, setSelectedAsset] = useState('P-101');
  const [assetDetails, setAssetDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ASSET_DEFAULTS[selectedAsset]) {
      setAssetDetails(ASSET_DEFAULTS[selectedAsset]);
    } else {
      // Fallback details if a custom searched asset is entered
      setAssetDetails({
        name: `Industrial Equipment ${selectedAsset}`,
        status: 'Operational',
        health: 80,
        area: 'Refinery Yard Complex',
        criticality: 'Medium',
        parameters: [
          { name: 'Operating State', value: 'Active', limit: 'Active / Stopped', status: 'normal' },
        ],
        timeline: [
          { date: new Date().toISOString().split('T')[0], type: 'safety', title: 'System Indexing', desc: 'Asset successfully added and mapped to Knowledge Graph.', icon: ShieldCheck, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' }
        ]
      });
    }
  }, [selectedAsset]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      setSelectedAsset(searchTerm.trim().toUpperCase());
    }
  };

  const getStatusColor = (status) => {
    if (status === 'Operational') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (status === 'Warning') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
  };

  const getCritColor = (crit) => {
    if (crit === 'Critical') return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    if (crit === 'High') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    return 'bg-slate-800 text-slate-300 border-slate-700/50';
  };

  const getParamColor = (status) => {
    if (status === 'warning') return 'text-amber-400';
    if (status === 'critical') return 'text-rose-400';
    return 'text-emerald-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Layout className="w-6 h-6 text-industrial-400" /> Asset Explorer
          </h2>
          <p className="text-slate-400 mt-1">Cross-examine equipment specifications, active telemetry thresholds, and event logs</p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:max-w-md">
          <div className="relative flex-1">
            <input 
              type="text" 
              className="input-field py-2 pr-10" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              placeholder="Enter tag (e.g. P-101, COMP-201, HX-305)"
            />
            <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-3.5" />
          </div>
          <button type="submit" className="btn-primary py-2 px-4 text-sm font-semibold">Inspect</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.keys(ASSET_DEFAULTS).map((tag) => (
          <button 
            key={tag} 
            onClick={() => { setSelectedAsset(tag); setSearchTerm(tag); }} 
            className={`text-xs px-3.5 py-1.5 rounded-full border transition-all duration-300 font-semibold ${selectedAsset === tag ? 'bg-industrial-600/20 border-industrial-500 text-industrial-300' : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:text-slate-200'}`}
          >
            {tag}
          </button>
        ))}
      </div>

      {assetDetails && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Spec Card */}
            <div className="glass-panel border-slate-800/80">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <span className="text-xs font-semibold text-industrial-400 uppercase tracking-widest">{selectedAsset}</span>
                  <h3 className="text-xl font-bold mt-1 text-slate-100">{assetDetails.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Location: {assetDetails.area}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge border text-xs ${getStatusColor(assetDetails.status)}`}>{assetDetails.status}</span>
                  <span className={`badge border text-xs ${getCritColor(assetDetails.criticality)}`}>{assetDetails.criticality} Criticality</span>
                </div>
              </div>

              {/* Health Gauge Simulation */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 items-center">
                <div className="flex flex-col items-center justify-center p-4 bg-slate-950/40 rounded-2xl border border-slate-800/50">
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path className="text-slate-800" strokeWidth="2.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                      <path 
                        className={assetDetails.health > 80 ? 'text-emerald-500' : 'text-amber-500'} 
                        strokeDasharray={`${assetDetails.health}, 100`} 
                        strokeWidth="2.5" 
                        strokeLinecap="round" 
                        stroke="currentColor" 
                        fill="none" 
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" 
                      />
                    </svg>
                    <div className="absolute text-center">
                      <p className="text-2xl font-extrabold">{assetDetails.health}%</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Health Score</p>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-4">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5"><Activity className="w-4 h-4 text-industrial-400" /> Threshold Parameters</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {assetDetails.parameters.map((param, index) => (
                      <div key={index} className="p-3 bg-slate-950/30 border border-slate-800/40 rounded-xl">
                        <p className="text-xs text-slate-500 font-semibold">{param.name}</p>
                        <p className={`text-lg font-bold mt-0.5 ${getParamColor(param.status)}`}>{param.value}</p>
                        <p className="text-[10px] text-slate-600 mt-0.5 font-medium">Design envelope: {param.limit}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Event Timeline */}
            <div className="glass-panel border-slate-800/80">
              <h3 className="font-bold text-lg text-slate-100 mb-6 flex items-center gap-2">
                <Activity className="w-5 h-5 text-industrial-400" /> Maintenance & Event Timeline
              </h3>
              
              <div className="relative pl-6 border-l border-slate-800 space-y-8">
                {assetDetails.timeline.map((event, index) => {
                  const Icon = event.icon;
                  return (
                    <div key={index} className="relative group">
                      {/* Timeline dot */}
                      <div className={`absolute -left-[35px] top-1 w-6 h-6 rounded-full border border-slate-800 flex items-center justify-center ${event.color}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      
                      <div className="bg-slate-900/30 border border-slate-800/50 hover:border-slate-700/60 rounded-xl p-4 transition-all duration-300">
                        <div className="flex items-center justify-between gap-4">
                          <h4 className="font-semibold text-slate-200 text-sm">{event.title}</h4>
                          <span className="text-xs text-slate-500 font-semibold mono">{event.date}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1.5">{event.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          <div className="space-y-6">
            {/* P&ID Drawing visualization simulation */}
            <div className="glass-panel border-slate-800/80 p-5">
              <h4 className="font-bold text-slate-100 text-sm mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-industrial-400" /> Engineering Reference Drawing
              </h4>
              <div className="bg-slate-950 border border-slate-800/80 rounded-xl overflow-hidden aspect-video flex flex-col justify-center items-center relative group cursor-pointer shadow-inner">
                {/* Visual grid blueprint representation */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(12,140,233,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(12,140,233,0.06)_1px,transparent_1px)] bg-[size:10px_10px]" />
                <div className="w-11/12 h-5/6 border border-industrial-500/20 rounded relative z-10 flex items-center justify-center">
                  <div className="text-[10px] text-industrial-400/80 font-mono text-center p-3">
                    <p className="font-semibold text-[11px] mb-1">PID-OPS-{selectedAsset}-01A</p>
                    <p>SYSTEM LOOPS ACTIVE</p>
                    <div className="flex justify-center gap-2 mt-2">
                      <span className="px-1 bg-industrial-950/60 border border-industrial-500/40 text-industrial-300 font-bold">TAG:{selectedAsset}</span>
                      <span className="px-1 bg-slate-900 border border-slate-700 text-slate-400">HX-305</span>
                    </div>
                  </div>
                </div>
                <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[1px] z-20">
                  <span className="btn-secondary py-1.5 px-3 text-xs flex items-center gap-1.5">
                    <Layout className="w-3.5 h-3.5 text-industrial-400" /> Expand P&ID Layout
                  </span>
                </div>
              </div>
            </div>

            {/* QA Prompt Shortcut */}
            <div className="glass-panel border-slate-800/80 bg-gradient-to-br from-industrial-950/20 to-slate-900/40">
              <h4 className="font-bold text-slate-100 text-sm mb-2">Copilot Shortcuts</h4>
              <p className="text-xs text-slate-400 mb-4">Click to send direct inquiries about {selectedAsset} in the Copilot:</p>
              <div className="space-y-2">
                {[
                  `Why did ${selectedAsset} fail last year?`,
                  `Show operating manuals for ${selectedAsset}`,
                  `What compliance gaps affect ${selectedAsset}?`
                ].map((q, i) => (
                  <a 
                    key={i} 
                    href={`/copilot?q=${encodeURIComponent(q)}`} 
                    className="text-xs bg-slate-950/60 hover:bg-slate-900/80 border border-slate-800 hover:border-slate-700 text-slate-300 p-2.5 rounded-xl block transition-all duration-300 truncate font-medium hover:text-industrial-300"
                  >
                    "{q}"
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

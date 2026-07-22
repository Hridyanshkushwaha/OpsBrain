import { useState } from 'react';
import { Wrench, AlertCircle, CheckCircle, Clock, FileText, Settings, Hammer, ShieldAlert, Cpu } from 'lucide-react';
import { analyzeMaintenance } from '../api';

const EQUIPMENT = ['P-101', 'P-102', 'COMP-201', 'HX-305', 'T-401', 'V-201'];

const SYMPTOM_CHECKBOXES = [
  { id: 'vibration', label: 'High Vibration Level (> 4.5 mm/s)' },
  { id: 'seal_leak', label: 'Mechanical Seal Seepage / Liquid Leak' },
  { id: 'temperature', label: 'Abnormal Bearing Temp (> 70°C)' },
  { id: 'pressure_drop', label: 'Differential Pressure Drop' },
  { id: 'cavitation_noise', label: 'Loud Humming / Crackling Noise' },
];

export default function Maintenance() {
  const [tag, setTag] = useState('P-101');
  const [symptoms, setSymptoms] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [spareChecklist, setSpareChecklist] = useState({});

  const toggleSymptom = (id) => {
    setSelectedSymptoms(prev => {
      const updated = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      // Sync symptoms text
      const labels = updated.map(x => SYMPTOM_CHECKBOXES.find(s => s.id === x).label);
      setSymptoms(labels.join(', '));
      return updated;
    });
  };

  const analyze = async () => {
    setLoading(true);
    try {
      const res = await analyzeMaintenance(tag, symptoms);
      setResult(res);
      
      // Initialize spares checklist status
      const checklist = {};
      res.recommendations?.forEach((rec) => {
        if (rec.toLowerCase().includes('spare')) {
          const partsStr = rec.split(':').pop();
          partsStr.split(',').forEach((part) => {
            checklist[part.trim()] = false;
          });
        }
      });
      setSpareChecklist(checklist);
    } catch { setResult(null); }
    setLoading(false);
  };

  const toggleSpare = (part) => {
    setSpareChecklist(prev => ({ ...prev, [part]: !prev[part] }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Wrench className="w-6 h-6 text-industrial-400" /> Maintenance Intelligence & RCA
        </h2>
        <p className="text-slate-400 mt-1">Fuses work order logs and OEM manuals to deliver predictive maintenance diagnostics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form Control */}
        <div className="card space-y-5 border-slate-800/80 bg-slate-900/30">
          <h3 className="font-bold text-slate-100 flex items-center gap-1.5"><Settings className="w-5 h-5 text-industrial-400" /> Diagnostic Inputs</h3>
          
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Select Equipment Tag</label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {EQUIPMENT.map((e) => (
                <button 
                  key={e} 
                  onClick={() => setTag(e)} 
                  className={`text-xs px-3.5 py-1.5 rounded-full border transition-all duration-300 font-bold ${tag === e ? 'bg-industrial-600/20 border-industrial-500 text-industrial-300' : 'border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-200'}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-800/60 pt-4">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Observed Symptoms</label>
            <div className="space-y-2">
              {SYMPTOM_CHECKBOXES.map((sym) => (
                <label key={sym.id} className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer p-2 bg-slate-950/20 hover:bg-slate-900/30 border border-slate-850 rounded-xl transition-colors">
                  <input 
                    type="checkbox" 
                    checked={selectedSymptoms.includes(sym.id)} 
                    onChange={() => toggleSymptom(sym.id)}
                    className="rounded border-slate-800 text-industrial-600 focus:ring-industrial-500 bg-slate-950 w-4 h-4 mt-0.5" 
                  />
                  <span>{sym.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-800/60 pt-4">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Additional Symptom Notes</label>
            <textarea 
              className="input-field h-24 resize-none text-xs leading-relaxed" 
              value={symptoms} 
              onChange={(e) => setSymptoms(e.target.value)} 
              placeholder="e.g. Leakage from drive shaft seal casing, abnormal temperatures..." 
            />
          </div>

          <button onClick={analyze} disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
            <Hammer className="w-4 h-4" />
            <span>{loading ? 'Running Diagnostics...' : 'Run Dynamic RCA'}</span>
          </button>
        </div>

        {/* Right Details Results Dashboard */}
        {result ? (
          <div className="lg:col-span-2 space-y-6 animate-slide-up">
            <div className="glass-panel border-slate-800/80">
              {/* Asset Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <span className="text-[10px] text-industrial-400 font-bold uppercase tracking-widest">Diagnostic Report</span>
                  <h3 className="text-xl font-bold mt-0.5 text-slate-100 mono flex items-center gap-1.5">
                    <Cpu className="w-5 h-5 text-industrial-400" /> {result.equipment_tag}
                  </h3>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className={`badge border text-[11px] ${result.failure_probability > 0.35 ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 glow-rose' : 'bg-amber-500/10 text-amber-400 border-amber-500/20 glow-amber'}`}>
                    Active Risk: {(result.failure_probability * 100).toFixed(0)}%
                  </span>
                  <span className="badge bg-slate-950 border border-slate-800 text-slate-400 text-[11px] font-semibold">Confidence: {(result.confidence * 100).toFixed(0)}%</span>
                </div>
              </div>

              <div className="py-4 text-xs text-slate-400 flex items-center gap-2">
                <Clock className="w-4 h-4 text-industrial-400" /> 
                <span>Next Predictive PM Window: <strong className="text-slate-200">{result.next_maintenance_window}</strong></span>
              </div>

              {/* RCA Flow Chart Visual representation */}
              <div className="border-t border-slate-800/60 pt-5 mb-6">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Root Cause Flowchart Map</h4>
                <div className="bg-slate-950/40 border border-slate-800/50 rounded-2xl p-4 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
                  {/* Root Node */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs font-bold text-slate-300 relative z-10 shadow-lg select-none">
                    Asset: {result.equipment_tag}
                  </div>
                  
                  {/* Vertical Line */}
                  <div className="w-0.5 h-6 bg-slate-800 z-0" />
                  
                  {/* Branch nodes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full relative z-10">
                    {result.root_causes?.slice(0, 2).map((rc, i) => (
                      <div key={i} className="bg-slate-900/60 border border-slate-850 p-3 rounded-xl flex flex-col justify-between hover:border-slate-800 transition-all duration-300">
                        <div className="flex items-center justify-between text-xs border-b border-slate-850 pb-2 mb-2 font-semibold">
                          <span className="text-slate-200">{rc.mode}</span>
                          <span className="text-industrial-400">{(rc.probability * 100).toFixed(0)}%</span>
                        </div>
                        <ul className="space-y-1">
                          {rc.causes?.map((c, j) => (
                            <li key={j} className="text-[10px] text-slate-500 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3 text-rose-500/80 flex-shrink-0" />
                              <span className="truncate">{c}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recommendations */}
              <div className="space-y-3 mb-6">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Troubleshooting Steps</h4>
                <ul className="space-y-2">
                  {result.recommendations?.filter(r => !r.toLowerCase().includes('spare')).map((r, i) => (
                    <li key={i} className="text-xs text-slate-300 flex items-start gap-2.5 bg-slate-950/20 p-2.5 rounded-xl border border-slate-850 hover:border-slate-800 transition-all duration-300">
                      <CheckCircle className="w-4.5 h-4.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                      <span className="leading-relaxed">{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Dynamic Spare parts checklist */}
              {Object.keys(spareChecklist).length > 0 && (
                <div className="border-t border-slate-800/60 pt-5 mb-6">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Parts Inventory Allocation</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Object.keys(spareChecklist).map((part) => (
                      <label 
                        key={part} 
                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all duration-300 text-xs font-medium ${spareChecklist[part] ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300 shadow-md' : 'bg-slate-950/20 border-slate-850 hover:border-slate-800 text-slate-400'}`}
                      >
                        <input 
                          type="checkbox" 
                          checked={spareChecklist[part]} 
                          onChange={() => toggleSpare(part)}
                          className="rounded border-slate-800 text-emerald-600 focus:ring-emerald-500 bg-slate-950 w-4.5 h-4.5"
                        />
                        <span>{part}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Work Orders */}
              <div className="border-t border-slate-800/60 pt-5">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Historical Reference Documents</h4>
                <div className="flex flex-wrap gap-2">
                  {result.related_work_orders?.map((wo, i) => (
                    <span key={i} className="badge bg-slate-950 border border-slate-800 text-slate-300 py-1.5 px-3 rounded-xl text-[10px] font-semibold flex items-center gap-1.5 select-all">
                      <FileText className="w-3.5 h-3.5 text-industrial-400" />{wo}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 glass-panel border-slate-800/80 flex flex-col justify-center items-center text-center p-8 min-h-[45vh]">
            <ShieldAlert className="w-12 h-12 text-slate-800 mb-3" />
            <h3 className="font-bold text-slate-400 text-sm">Awaiting Diagnostics</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-[280px]">Select an equipment tag, check active symptom checkboxes, and hit Run Dynamic RCA to view root causes and inventory checks.</p>
          </div>
        )}
      </div>
    </div>
  );
}

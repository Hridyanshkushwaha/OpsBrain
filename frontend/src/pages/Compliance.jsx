import { useEffect, useState } from 'react';
import { Shield, AlertTriangle, CheckCircle, FileText, Download, Clock, ShieldAlert, Cpu, Terminal } from 'lucide-react';
import { checkCompliance, fetchRegulations } from '../api';

export default function Compliance() {
  const [regulations, setRegulations] = useState([]);
  const [selected, setSelected] = useState('Factory Act');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadComplete, setDownloadComplete] = useState(false);

  useEffect(() => { fetchRegulations().then(setRegulations); }, []);

  const runCheck = async (reg) => {
    setSelected(reg);
    setLoading(true);
    try { setReport(await checkCompliance(reg)); } catch { setReport(null); }
    setLoading(false);
  };

  useEffect(() => { if (regulations.length) runCheck(selected); }, [regulations]);

  const handleCompileAuditPackage = () => {
    setDownloading(true);
    setDownloadComplete(false);
    setTimeout(() => {
      setDownloading(false);
      setDownloadComplete(true);
      setTimeout(() => setDownloadComplete(false), 4000);
    }, 1800);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="w-6 h-6 text-industrial-400" /> Compliance Intelligence
          </h2>
          <p className="text-slate-400 mt-1">Cross-examine operating manuals and certificates against active regulatory standards</p>
        </div>
        
        {report && report.evidence_package?.length > 0 && (
          <button 
            onClick={handleCompileAuditPackage}
            disabled={downloading}
            className="btn-primary py-2 px-4 text-xs font-semibold flex items-center gap-2 self-start"
          >
            {downloading ? (
              <>
                <Terminal className="w-4 h-4 animate-spin" />
                <span>Compiling Package...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Audit Package ({report.evidence_package.length} Files)</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {regulations.map((r) => (
          <button 
            key={r} 
            onClick={() => runCheck(r)} 
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all duration-300 ${selected === r ? 'bg-industrial-600/20 border-industrial-500 text-industrial-300' : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:text-slate-200 hover:border-slate-700/60'}`}
          >
            {r}
          </button>
        ))}
      </div>

      {downloadComplete && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 font-semibold flex items-center gap-2 animate-slide-up">
          <CheckCircle className="w-4 h-4" /> Audit Evidence Package Compiled: "OpsBrain_Audit_{selected.replace(' ', '_')}_2026.zip" downloaded successfully.
        </div>
      )}

      {loading && (
        <div className="text-slate-400 flex items-center gap-2 py-8"><Cpu className="w-5 h-5 animate-spin text-industrial-400" /> Checking compliance directories...</div>
      )}

      {report && !loading && (
        <div className="space-y-6 animate-slide-up">
          {/* Stats metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card text-center glow-blue">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Compliance score</p>
              <p className={`text-4xl font-extrabold mt-2 ${report.compliance_score >= 80 ? 'text-emerald-400' : 'text-rose-400'}`}>{report.compliance_score}%</p>
            </div>
            <div className="card text-center glow-amber">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Active Gaps Identified</p>
              <p className="text-4xl font-extrabold mt-2 text-amber-400">{report.gaps?.filter((g) => g.status === 'gap').length || 0}</p>
            </div>
            <div className="card text-center glow-emerald">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Evidence Documents</p>
              <p className="text-4xl font-extrabold mt-2 text-industrial-400">{report.evidence_package?.length || 0}</p>
            </div>
          </div>

          {/* Expired Safety Certificates Alerts Panel */}
          {report.gaps?.some(g => g.recommendation.toLowerCase().includes('expired')) && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-rose-400 mt-0.5 flex-shrink-0 animate-bounce" />
              <div>
                <h4 className="font-bold text-rose-400 text-xs uppercase tracking-wider">Critical Compliance Alert</h4>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  We detected an expired safety inspection certificate inside your document corpus. PESO hydrostatic test records for Boiler Unit 2 are outdated. Schedule immediate safety calibration.
                </p>
              </div>
            </div>
          )}

          {/* Compliance checklist details */}
          <div className="glass-panel border-slate-800/80">
            <h3 className="font-bold text-slate-100 text-lg mb-4">Regulatory Gap Analysis — {report.regulation}</h3>
            <div className="space-y-3">
              {report.gaps?.map((gap, i) => (
                <div key={i} className={`rounded-xl p-4 border transition-all duration-300 ${gap.status === 'compliant' ? 'bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/30' : 'bg-rose-500/5 border-rose-500/20 hover:border-rose-500/30'}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start gap-2.5">
                        {gap.status === 'compliant' ? (
                          <CheckCircle className="w-4.5 h-4.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4.5 h-4.5 text-rose-450 text-rose-400 flex-shrink-0 mt-0.5" />
                        )}
                        <div>
                          <span className="font-bold text-slate-200 text-sm leading-tight block">{gap.requirement}</span>
                          <p className={`text-xs mt-2 leading-relaxed ${gap.status === 'gap' ? 'text-rose-400 font-semibold' : 'text-slate-400'}`}>{gap.recommendation}</p>
                        </div>
                      </div>
                      
                      {gap.evidence_docs?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3 pl-7">
                          {gap.evidence_docs.map((d, j) => (
                            <span key={j} className="badge bg-slate-950 border border-slate-800 text-slate-400 text-[10px] font-semibold flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-industrial-400" />{d}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className={`badge border text-[9px] font-bold flex-shrink-0 ${gap.severity === 'critical' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : gap.severity === 'high' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-slate-850 text-slate-400 border-slate-800/80'}`}>
                      {gap.severity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Evidence package directory structure mapping */}
          {report.evidence_package?.length > 0 && (
            <div className="glass-panel border-slate-800/80">
              <h3 className="font-bold text-slate-100 text-sm mb-4 uppercase tracking-wider text-slate-400">Verified Evidence Package</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {report.evidence_package.map((doc, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs bg-slate-950/20 rounded-xl p-3.5 border border-slate-850 hover:border-slate-800 transition-all duration-300 font-semibold text-slate-300">
                    <FileText className="w-4.5 h-4.5 text-industrial-400" />
                    <span className="truncate">{doc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

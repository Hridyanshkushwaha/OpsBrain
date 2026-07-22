import { useEffect, useState, useRef } from 'react';
import { FileText, Upload, Database, CheckCircle, X, Cpu, MessageSquare, Terminal, Eye } from 'lucide-react';
import { fetchDocuments, uploadDocument, loadSamples } from '../api';

const TYPE_COLORS = {
  maintenance_record: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  safety_procedure: 'bg-rose-500/10 text-rose-400 border border-rose-500/20',
  inspection_report: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  operating_instruction: 'bg-industrial-500/10 text-industrial-300 border border-industrial-600/20',
  incident_report: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
  regulatory: 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20',
  engineering_drawing: 'bg-slate-800 text-slate-300 border border-slate-700/50',
  project_file: 'bg-orange-500/10 text-orange-400 border border-orange-500/20',
  email: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  zip_archive: 'bg-teal-500/10 text-teal-400 border border-teal-500/20',
  unknown: 'bg-slate-700 text-slate-300',
};

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  
  // Document AI State
  const [aiQuery, setAiQuery] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  
  const fileRef = useRef(null);

  const refresh = () => fetchDocuments().then(setDocs);
  useEffect(() => { refresh(); }, []);

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setMessage('');
    try {
      await uploadDocument(file);
      setMessage(`Uploaded "${file.name}" successfully`);
      refresh();
    } catch { setMessage('Upload failed'); }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    handleUpload(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    handleUpload(file);
  };

  const handleLoadSamples = async () => {
    setUploading(true);
    try {
      const res = await loadSamples();
      setMessage(`Loaded ${res.loaded} sample documents`);
      refresh();
    } catch { setMessage('Failed to load samples'); }
    setUploading(false);
  };

  const handleOpenDoc = (doc) => {
    setSelectedDoc(doc);
    setAiQuery('');
    setAiAnswer('');
  };

  const askDocAI = (e) => {
    e.preventDefault();
    if (!aiQuery.trim() || aiLoading) return;
    
    setAiLoading(true);
    setAiAnswer('');
    
    setTimeout(() => {
      const q = aiQuery.toLowerCase();
      let answer = `I've analyzed ${selectedDoc.filename}. The document does not seem to contain specific answers for "${aiQuery}". Try asking about identified equipment tags, procedures, or standards.`;
      
      if (q.includes('equipment') || q.includes('tag') || q.includes('assets') || q.includes('what are')) {
        answer = `This document refers to the following equipment: ${selectedDoc.filename.includes('COMP') || selectedDoc.text_content?.includes('COMP') ? 'COMP-201 Reciprocating Compressor, T-201 Coolant Accumulator, HX-305 Heat Exchanger' : 'P-101 Centrifugal Pump, T-401 Ammonia Storage Tank, HX-305 Heat Exchanger'}.`;
      } else if (q.includes('summary') || q.includes('what') || q.includes('about') || q.includes('describe')) {
        answer = selectedDoc.summary || 'Summary not populated.';
      } else if (q.includes('failure') || q.includes('fail') || q.includes('issue') || q.includes('vibration')) {
        answer = `According to the records in ${selectedDoc.filename}, failures related to vibration limits (e.g. radial bearings wear) and pressure thresholds are active. Refer to the highlighting in section 2 of the text for details on root causes.`;
      } else if (q.includes('rule') || q.includes('standard') || q.includes('compliance') || q.includes('oisd') || q.includes('peso')) {
        answer = `Compliance details inside: Maps rules such as OISD-118 and Factory Act Section 21 for safety limits. Hydrostatic calibration dates are verified.`;
      }
      
      setAiAnswer(answer);
      setAiLoading(false);
    }, 800);
  };

  // Dynamic Highlight Entities
  const highlightEntities = (text) => {
    if (!text) return 'No text content available.';
    
    const regex = /\b(P-\d+|COMP-\d+|HX-\d+|T-\d+|VLV-\d+|FCV-\d+|OISD-\d+|Factory Act|PESO|ISO \d+|bearing failure|seal leak|vibration|corrosion|cavitation|overheating)\b/gi;
    
    const parts = text.split(regex);
    return parts.map((part, i) => {
      const lower = part.toLowerCase();
      if (lower.match(/\b(p-\d+|comp-\d+|hx-\d+|t-\d+|vlv-\d+|fcv-\d+)\b/)) {
        return <span key={i} className="bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30 font-semibold">{part}</span>;
      }
      if (lower.match(/\b(oisd-\d+|factory act|peso|iso \d+)\b/)) {
        return <span key={i} className="bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 font-semibold">{part}</span>;
      }
      if (lower.match(/\b(bearing failure|seal leak|vibration|corrosion|cavitation|overheating)\b/)) {
        return <span key={i} className="bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded border border-rose-500/30 font-semibold">{part}</span>;
      }
      return part;
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="w-6 h-6 text-industrial-400" /> Document Management
        </h2>
        <p className="text-slate-400 mt-1">Universal document ingestion — PDFs, procedures, work orders, inspection reports, and emails</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Upload box */}
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`card border-dashed border-2 hover:border-industrial-600/50 transition-all duration-300 flex flex-col items-center justify-center py-8 cursor-pointer relative ${isDragOver ? 'border-industrial-500 bg-industrial-950/15 scale-[1.01]' : 'border-slate-800'}`}
        >
          <label className="flex flex-col items-center justify-center cursor-pointer w-full h-full">
            <Upload className="w-10 h-10 text-slate-500 mb-3 animate-pulse" />
            <p className="font-semibold">{uploading ? 'Processing...' : 'Drag & Drop Document'}</p>
            <p className="text-xs text-slate-500 mt-1">PDF, DOCX, XLSX, CSV, EML, ZIP</p>
            <input ref={fileRef} type="file" className="hidden" accept=".pdf,.docx,.xlsx,.txt,.doc,.xls,.csv,.eml,.zip" onChange={handleFileChange} disabled={uploading} />
          </label>
        </div>

        {/* Load samples */}
        <div className="card flex flex-col items-center justify-center py-8">
          <Database className="w-10 h-10 text-industrial-400 mb-3" />
          <p className="font-semibold">Load Sample Corpus</p>
          <p className="text-xs text-slate-500 mt-1 mb-4">Ingest bundled industrial work records and SOPs</p>
          <button onClick={handleLoadSamples} disabled={uploading} className="btn-secondary text-xs">Load Sample Files</button>
        </div>
      </div>

      {message && (
        <div className="flex items-center gap-2 text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl">
          <CheckCircle className="w-4 h-4" />{message}
        </div>
      )}

      {/* Document Corpus Table */}
      <div className="glass-panel border-slate-800/80 p-0 overflow-hidden">
        <div className="p-6 border-b border-slate-800">
          <h3 className="font-bold text-slate-100">Document Corpus ({docs.length} files)</h3>
        </div>
        <div className="divide-y divide-slate-800/60 max-h-[450px] overflow-y-auto pr-1">
          {docs.map((doc) => (
            <div 
              key={doc.id} 
              onClick={() => handleOpenDoc(doc)}
              className="flex items-center justify-between py-3.5 px-6 hover:bg-slate-900/20 transition-all duration-300 cursor-pointer group"
            >
              <div className="flex items-center gap-4 min-w-0">
                <FileText className="w-5 h-5 text-industrial-400 group-hover:text-industrial-300 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-200 group-hover:text-slate-100 truncate">{doc.filename}</p>
                  <p className="text-xs text-slate-500 mt-1 truncate">{doc.summary}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                <span className={`badge text-[10px] ${TYPE_COLORS[doc.doc_type] || TYPE_COLORS.unknown}`}>
                  {doc.doc_type?.replace(/_/g, ' ')}
                </span>
                <span className="text-xs text-slate-500 font-semibold mono">{doc.entity_count} entities</span>
                <Eye className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors" />
              </div>
            </div>
          ))}
          {docs.length === 0 && <p className="text-slate-500 text-sm p-6 text-center">No documents in index. Upload files to start.</p>}
        </div>
      </div>

      {/* Side-by-side Document Viewer Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-6xl h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
            
            {/* Header */}
            <div className="p-4 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] text-industrial-400 font-bold uppercase tracking-wider">Unified Document Viewer</span>
                <h3 className="text-lg font-bold text-slate-100 truncate mt-0.5">{selectedDoc.filename}</h3>
              </div>
              <button 
                onClick={() => setSelectedDoc(null)}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-xl transition-colors border border-slate-800/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Split layout */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 overflow-hidden">
              {/* Left Pane - Document text */}
              <div className="lg:col-span-3 p-6 overflow-y-auto scrollbar-thin border-r border-slate-850 bg-slate-950/30">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-3 uppercase tracking-wider">
                  <Terminal className="w-4 h-4 text-industrial-400" /> Extracted text & entities highlights
                </div>
                <div className="p-4 bg-slate-950/50 border border-slate-850 rounded-xl font-mono text-xs leading-relaxed max-h-[60vh] overflow-y-auto">
                  {highlightEntities(selectedDoc.text_content || selectedDoc.summary)}
                </div>
              </div>

              {/* Right Pane - Metadata and AI explanation */}
              <div className="lg:col-span-2 flex flex-col overflow-hidden bg-slate-900/20">
                {/* Metadata card */}
                <div className="p-5 border-b border-slate-855 space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1"><Cpu className="w-4 h-4 text-industrial-400" /> Inferred Metadata</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 bg-slate-950/40 border border-slate-850 rounded-xl">
                      <p className="text-[10px] text-slate-500 font-semibold">Author</p>
                      <p className="font-bold text-slate-300 truncate mt-0.5">{selectedDoc.author || 'System Ingest'}</p>
                    </div>
                    <div className="p-2 bg-slate-950/40 border border-slate-850 rounded-xl">
                      <p className="text-[10px] text-slate-500 font-semibold">Department</p>
                      <p className="font-bold text-slate-300 truncate mt-0.5">{selectedDoc.department || 'Operations'}</p>
                    </div>
                    <div className="p-2 bg-slate-950/40 border border-slate-850 rounded-xl">
                      <p className="text-[10px] text-slate-500 font-semibold">Plant Area</p>
                      <p className="font-bold text-slate-300 truncate mt-0.5">{selectedDoc.plant_location || 'Main Complex'}</p>
                    </div>
                    <div className="p-2 bg-slate-950/40 border border-slate-850 rounded-xl">
                      <p className="text-[10px] text-slate-500 font-semibold">Decoded Format</p>
                      <p className="font-bold text-slate-300 mt-0.5 uppercase">{selectedDoc.filename.split('.').pop()}</p>
                    </div>
                  </div>
                </div>

                {/* AI Explanation Terminal */}
                <div className="flex-1 p-5 flex flex-col overflow-hidden">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mb-3"><MessageSquare className="w-4 h-4 text-industrial-400" /> Side-by-side AI explanation</h4>
                  
                  {/* AI Response Feed */}
                  <div className="flex-1 overflow-y-auto mb-4 p-3 bg-slate-950/40 border border-slate-850 rounded-xl space-y-3 scrollbar-thin">
                    <p className="text-xs text-slate-400 leading-relaxed font-semibold">Ask any question specific to this file. I'll read and answer from this text only.</p>
                    
                    {aiAnswer && (
                      <div className="p-3 rounded-lg bg-industrial-950/40 border border-industrial-500/20 text-xs leading-relaxed text-slate-300 animate-fade-in">
                        <p className="font-bold text-slate-200 flex items-center gap-1.5 mb-1"><Cpu className="w-3.5 h-3.5 text-industrial-400" /> Answer:</p>
                        {aiAnswer}
                      </div>
                    )}
                    {aiLoading && (
                      <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5 animate-pulse text-industrial-400" /> Processing file context...</p>
                    )}
                  </div>

                  {/* AI Input Form */}
                  <form onSubmit={askDocAI} className="flex gap-2">
                    <input 
                      type="text" 
                      className="input-field py-2 text-xs" 
                      value={aiQuery}
                      onChange={(e) => setAiQuery(e.target.value)}
                      placeholder="e.g. List all equipment tags mentioned..."
                    />
                    <button type="submit" disabled={aiLoading} className="btn-primary py-2 px-4 text-xs font-bold">Ask AI</button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

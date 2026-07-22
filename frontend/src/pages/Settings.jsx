import { useState } from 'react';
import { Sliders, KeyRound, Cpu, CheckCircle } from 'lucide-react';

export default function Settings() {
  const [embeddingModel, setEmbeddingModel] = useState('all-MiniLM-L6-v2');
  const [llmModel, setLlmModel] = useState('gpt-4o-mini');
  const [chunkSize, setChunkSize] = useState(800);
  const [chunkOverlap, setChunkOverlap] = useState(150);
  const [topK, setTopK] = useState(6);
  const [apiKey, setApiKey] = useState('sk-*************************');
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Sliders className="w-6 h-6 text-industrial-400" /> Platform Settings
        </h2>
        <p className="text-slate-400 mt-1">Configure your ingestion models, LLM parameters, and API integrations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel border-slate-800/80">
          <form onSubmit={handleSave} className="space-y-6">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-3">
              <Cpu className="w-5 h-5 text-industrial-400" /> AI & Ingestion Models
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Embedding Model</label>
                <select 
                  value={embeddingModel} 
                  onChange={(e) => setEmbeddingModel(e.target.value)} 
                  className="input-field bg-slate-950/80 border-slate-800/80 text-sm"
                >
                  <option value="all-MiniLM-L6-v2">Sentence Transformers: all-MiniLM-L6-v2 (Local)</option>
                  <option value="text-embedding-3-small">OpenAI: text-embedding-3-small (Cloud)</option>
                  <option value="text-embedding-3-large">OpenAI: text-embedding-3-large (Cloud)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">LLM Generator Model</label>
                <select 
                  value={llmModel} 
                  onChange={(e) => setLlmModel(e.target.value)} 
                  className="input-field bg-slate-950/80 border-slate-800/80 text-sm"
                >
                  <option value="gpt-4o-mini">GPT-4o-Mini (Recommended)</option>
                  <option value="gpt-4o">GPT-4o (Premium reasoning)</option>
                  <option value="local-llama3">Local Llama-3 (Fallback retrieval)</option>
                </select>
              </div>
            </div>

            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-3 pt-3">
              <Sliders className="w-5 h-5 text-industrial-400" /> Chunking Parameters
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Chunk Size (Words)</label>
                <input 
                  type="number" 
                  value={chunkSize} 
                  onChange={(e) => setChunkSize(Number(e.target.value))} 
                  className="input-field bg-slate-950/80 border-slate-800/80 text-sm" 
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Chunk Overlap (Words)</label>
                <input 
                  type="number" 
                  value={chunkOverlap} 
                  onChange={(e) => setChunkOverlap(Number(e.target.value))} 
                  className="input-field bg-slate-950/80 border-slate-800/80 text-sm" 
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">Top-K Retrieval Contexts</label>
                <input 
                  type="number" 
                  value={topK} 
                  onChange={(e) => setTopK(Number(e.target.value))} 
                  className="input-field bg-slate-950/80 border-slate-800/80 text-sm" 
                />
              </div>
            </div>

            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2 border-b border-slate-800 pb-3 pt-3">
              <KeyRound className="w-5 h-5 text-industrial-400" /> Third-party Keys
            </h3>

            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 block">OpenAI API Key</label>
              <input 
                type="password" 
                value={apiKey} 
                onChange={(e) => setApiKey(e.target.value)} 
                className="input-field bg-slate-950/80 border-slate-800/80 text-sm" 
                placeholder="sk-..."
              />
              <p className="text-[11px] text-slate-500 mt-1.5">If empty, OpsBrain uses dynamic template-based retrieval responses automatically.</p>
            </div>

            {saved && (
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <CheckCircle className="w-4 h-4" /> Config saved successfully! Backend re-indexing...
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3">
              <button type="button" className="btn-secondary">Reset to default</button>
              <button type="submit" className="btn-primary">Apply Settings</button>
            </div>
          </form>
        </div>

        <div className="space-y-6">
          <div className="glass-panel border-slate-800/80">
            <h4 className="font-bold text-slate-100 text-sm mb-3">Model Connectivity</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs border-b border-slate-800/60 pb-2">
                <span className="text-slate-400 font-semibold">SentenceTransformers</span>
                <span className="badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">ONLINE</span>
              </div>
              <div className="flex items-center justify-between text-xs border-b border-slate-800/60 pb-2">
                <span className="text-slate-400 font-semibold">OpenAI Connection</span>
                <span className="badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">CONFIGURED</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold">Local ChromaDB Store</span>
                <span className="badge bg-slate-800 text-slate-400 border border-slate-700/50 font-bold">IN-MEMORY</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

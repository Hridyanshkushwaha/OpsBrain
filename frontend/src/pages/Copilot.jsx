import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, FileText, Clock, Sparkles, X, Terminal, ArrowUpRight } from 'lucide-react';
import { sendChat, fetchDocuments } from '../api';
import { useSearchParams } from 'react-router-dom';

const SUGGESTED = [
  'What was the root cause of P-101 bearing failure?',
  'Show me hot work safety requirements per OISD-118',
  'What compliance gaps exist for Factory Act?',
  'Describe the T-401 near-miss incident',
  'What is the fouling status of HX-305?',
];

export default function Copilot() {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'I\'m your OpsBrain Copilot. Ask me about equipment, maintenance history, SOPs, safety procedures, or compliance gaps.', meta: null },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [activeSource, setActiveSource] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    fetchDocuments().then(setDocuments);
  }, []);

  useEffect(() => {
    const query = searchParams.get('q');
    if (query) {
      handleSend(query);
    }
  }, [searchParams]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = async (text) => {
    const msg = text || input;
    if (!msg.trim() || loading) return;
    setInput('');
    const userMsg = { role: 'user', content: msg };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    const history = messages.filter((m) => m.role !== 'assistant' || m.meta).map((m) => ({ role: m.role, content: m.content }));
    try {
      const res = await sendChat(msg, history);
      setMessages((prev) => [...prev, { role: 'assistant', content: res.answer, meta: res }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Error connecting to the knowledge engine. Ensure the backend is running.', meta: null }]);
    }
    setLoading(false);
  };

  const handleSelectSource = (source) => {
    const fullDoc = documents.find(d => d.id === source.doc_id || d.filename === source.filename);
    setActiveSource({
      ...source,
      author: fullDoc?.author || 'Unknown',
      dept: fullDoc?.department || 'Operations',
      loc: fullDoc?.plant_location || 'Main Complex',
      fullText: fullDoc?.text_content || fullDoc?.summary || 'No text preview available.'
    });
  };

  const renderHighlightedContent = (fullText, excerpt) => {
    if (!excerpt) return fullText;
    
    // Find index of the excerpt in full text (case insensitive)
    const index = fullText.toLowerCase().indexOf(excerpt.toLowerCase().substring(0, 50));
    if (index === -1) {
      return <p className="whitespace-pre-wrap text-slate-300 text-sm leading-relaxed">{fullText}</p>;
    }
    
    // Slice text before, matching, and after
    const before = fullText.substring(0, index);
    const match = fullText.substring(index, index + excerpt.length);
    const after = fullText.substring(index + excerpt.length);
    
    return (
      <p className="whitespace-pre-wrap text-slate-300 text-sm leading-relaxed">
        {before}
        <mark className="bg-industrial-500/30 text-industrial-100 px-1.5 py-0.5 rounded border border-industrial-500/40 font-semibold glow-blue">
          {match || excerpt}
        </mark>
        {after}
      </p>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      <div className="mb-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-industrial-400" /> Expert Knowledge Copilot
        </h2>
        <p className="text-slate-400 mt-1">RAG-powered conversational search across your full operations corpus</p>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-6 overflow-hidden">
        {/* Left Chat Pane */}
        <div className="lg:col-span-3 flex flex-col h-full bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden shadow-2xl">
          <div className="flex-1 overflow-y-auto space-y-4 p-5 scrollbar-thin">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
                {m.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-industrial-600/20 border border-industrial-600/30 flex items-center justify-center flex-shrink-0 shadow-md">
                    <Bot className="w-4 h-4 text-industrial-300" />
                  </div>
                )}
                <div className={`max-w-[80%] ${m.role === 'user' ? 'bg-industrial-600/10 border border-industrial-600/20 text-slate-100' : 'bg-slate-900/40 border border-slate-850'} rounded-2xl p-4 shadow-sm`}>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed text-slate-200">{m.content}</p>
                  
                  {m.meta && (
                    <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-3">
                      <div className="flex items-center gap-3 text-[10px] text-slate-500 font-semibold tracking-wider uppercase">
                        <span>Confidence: {(m.meta.confidence * 100).toFixed(0)}%</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{m.meta.response_time_ms}ms</span>
                      </div>
                      
                      {m.meta.sources?.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cited Sources:</p>
                          <div className="flex flex-wrap gap-2">
                            {m.meta.sources.map((s, j) => (
                              <button 
                                key={j} 
                                onClick={() => handleSelectSource(s)}
                                className="text-xs bg-slate-950/60 hover:bg-slate-900/80 border border-slate-850 hover:border-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-slate-300 font-semibold transition-all duration-300 group shadow-inner"
                              >
                                <FileText className="w-3.5 h-3.5 text-industrial-400" />
                                <span className="max-w-[120px] truncate">{s.filename}</span>
                                <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-industrial-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700/50 flex items-center justify-center flex-shrink-0 shadow-md">
                    <User className="w-4 h-4 text-slate-300" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-industrial-600/20 border border-industrial-600/30 flex items-center justify-center shadow-md">
                  <Bot className="w-4 h-4 text-industrial-300 animate-pulse" />
                </div>
                <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-4 text-xs text-slate-400 font-semibold flex items-center gap-2 shadow-sm">
                  <Terminal className="w-3.5 h-3.5 animate-pulse text-industrial-400" /> Scanning document indexes...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="p-4 border-t border-slate-800/60 bg-slate-950/20">
            <div className="flex flex-wrap gap-1.5 mb-3">
              {SUGGESTED.map((q) => (
                <button key={q} onClick={() => handleSend(q)} className="text-[10px] bg-slate-900/60 hover:bg-slate-800 border border-slate-850 hover:border-slate-800 text-slate-300 px-3 py-1.5 rounded-full font-semibold transition-all duration-300">
                  {q}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input className="input-field py-3" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder="Ask about equipment failures, regulatory compliance, work orders..." />
              <button onClick={() => handleSend()} disabled={loading} className="btn-primary flex items-center gap-2 px-6">
                <Send className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Source Inspector Pane */}
        <div className="lg:col-span-2 flex flex-col h-full bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden shadow-2xl relative">
          {activeSource ? (
            <div className="flex flex-col h-full animate-fade-in">
              <div className="p-4 bg-slate-950/30 border-b border-slate-800 flex items-center justify-between">
                <div className="min-w-0">
                  <span className="text-[10px] text-industrial-400 font-bold uppercase tracking-widest">Document Workspace</span>
                  <h3 className="font-bold text-slate-200 text-sm truncate flex items-center gap-1.5 mt-0.5">
                    <FileText className="w-4 h-4 text-industrial-400" /> {activeSource.filename}
                  </h3>
                </div>
                <button onClick={() => setActiveSource(null)} className="p-1 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-300 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Source Metadata */}
              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-950/10 border-b border-slate-800 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                <div className="p-2 bg-slate-950/30 rounded border border-slate-850 text-center">
                  <p className="text-[9px] text-slate-500">Author</p>
                  <p className="text-slate-300 truncate mt-0.5">{activeSource.author}</p>
                </div>
                <div className="p-2 bg-slate-950/30 rounded border border-slate-850 text-center">
                  <p className="text-[9px] text-slate-500">Department</p>
                  <p className="text-slate-300 truncate mt-0.5">{activeSource.dept}</p>
                </div>
                <div className="p-2 bg-slate-950/30 rounded border border-slate-850 text-center">
                  <p className="text-[9px] text-slate-500">Location</p>
                  <p className="text-slate-300 truncate mt-0.5">{activeSource.loc}</p>
                </div>
              </div>

              {/* Document Text viewer with HIGHLIGHTED passage */}
              <div className="flex-1 p-5 overflow-y-auto scrollbar-thin bg-slate-950/40">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Document Transcripts</h4>
                {renderHighlightedContent(activeSource.fullText, activeSource.excerpt)}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center text-slate-500">
              <FileText className="w-10 h-10 text-slate-800 mb-3" />
              <h3 className="font-bold text-sm text-slate-400">Cited Document Inspector</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-[200px]">Click any source citation link in a chat response to inspect the full source text and matched passage highlights.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

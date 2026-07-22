import { useEffect, useState, useRef } from 'react';
import { Network, ZoomIn, ZoomOut, RefreshCw, Search, X, Layers, HelpCircle } from 'lucide-react';
import { fetchKnowledgeGraph, fetchLessonsTrends } from '../api';
import { useNavigate } from 'react-router-dom';

const TYPE_COLORS = {
  document: '#0c8ce9',
  equipment: '#10b981',
  regulatory_reference: '#f59e0b',
  failure_mode: '#f43f5e',
  process_parameter: '#8b5cf6',
  procedure: '#06b6d4',
  date: '#64748b',
  personnel: '#ec4899',
  unknown: '#475569',
};

export default function KnowledgeGraphPage() {
  const [graph, setGraph] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');
  const [connections, setConnections] = useState([]);
  
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const nodesRef = useRef([]);
  const linksRef = useRef([]);
  const navigate = useNavigate();

  // Pan and Zoom state
  const transformRef = useRef({ x: 0, y: 0, zoom: 1 });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const draggedNodeRef = useRef(null);

  const load = () => {
    fetchKnowledgeGraph(80).then((data) => {
      setGraph(data);
      // Initialize physics nodes
      const w = 800;
      const h = 500;
      const cx = w / 2;
      const cy = h / 2;
      
      const nodes = (data.nodes || []).map((n, i) => {
        const angle = (2 * Math.PI * i) / data.nodes.length;
        const radius = 150 + Math.random() * 50;
        return {
          ...n,
          x: cx + radius * Math.cos(angle),
          y: cy + radius * Math.sin(angle),
          vx: 0,
          vy: 0,
          radius: n.type === 'document' ? 10 : 6 + Math.min(n.doc_count || 1, 6),
        };
      });

      nodesRef.current = nodes;
      linksRef.current = data.edges || [];
    });
  };

  useEffect(() => {
    load();
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  // Update selected node connections
  useEffect(() => {
    if (!selectedNode || !graph) {
      setConnections([]);
      return;
    }
    const related = [];
    (graph.edges || []).forEach(e => {
      if (e.source === selectedNode.id) {
        const targetNode = (graph.nodes || []).find(n => n.id === e.target);
        if (targetNode) related.push({ ...targetNode, relation: e.relation });
      } else if (e.target === selectedNode.id) {
        const sourceNode = (graph.nodes || []).find(n => n.id === e.source);
        if (sourceNode) related.push({ ...sourceNode, relation: e.relation });
      }
    });
    setConnections(related);
  }, [selectedNode, graph]);

  // Main physics loop and Canvas rendering
  useEffect(() => {
    if (!graph || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Handle retina display
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    // Center layout on first load if transform is zero
    if (transformRef.current.x === 0 && transformRef.current.y === 0) {
      transformRef.current.x = 0;
      transformRef.current.y = 0;
    }

    const runPhysicsAndDraw = () => {
      const nodes = nodesRef.current;
      const links = linksRef.current;
      const cx = w / 2;
      const cy = h / 2;

      // 1. Repulsion (Charge) force
      for (let i = 0; i < nodes.length; i++) {
        const n1 = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const n2 = nodes[j];
          const dx = n2.x - n1.x;
          const dy = n2.y - n1.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const minDist = 80;
          if (dist < minDist) {
            const force = (minDist - dist) * 0.08;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            n1.vx -= fx;
            n1.vy -= fy;
            n2.vx += fx;
            n2.vy += fy;
          }
        }
      }

      // 2. Attraction (Spring) force for links
      links.forEach((link) => {
        const s = nodes.find(n => n.id === link.source);
        const t = nodes.find(n => n.id === link.target);
        if (!s || !t) return;
        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const desiredDist = 100;
        const force = (dist - desiredDist) * 0.015 * Math.min(link.weight, 2);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        s.vx += fx;
        s.vy += fy;
        t.vx -= fx;
        t.vy -= fy;
      });

      // 3. Gravity center force
      nodes.forEach((n) => {
        const dx = cx - n.x;
        const dy = cy - n.y;
        n.vx += dx * 0.003;
        n.vy += dy * 0.003;
      });

      // 4. Update nodes position
      nodes.forEach((n) => {
        if (n === draggedNodeRef.current) return; // Keep dragged node at mouse position
        n.vx *= 0.85; // Friction
        n.vy *= 0.85;
        n.x += n.vx;
        n.y += n.vy;
      });

      // 5. Draw
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#090d16'; // Deep background matching body
      ctx.fillRect(0, 0, w, h);

      // Save canvas state for pan/zoom
      ctx.save();
      ctx.translate(transformRef.current.x, transformRef.current.y);
      ctx.scale(transformRef.current.zoom, transformRef.current.zoom);

      // Draw Links
      links.forEach((link) => {
        const s = nodes.find(n => n.id === link.source);
        const t = nodes.find(n => n.id === link.target);
        if (!s || !t) return;

        // Hide links if source or target type filter does not match
        if (selectedTypeFilter !== 'all') {
          if (s.type !== selectedTypeFilter && t.type !== selectedTypeFilter) return;
        }

        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.3)';
        ctx.lineWidth = Math.min(link.weight || 1, 2.5);
        ctx.stroke();
      });

      // Draw Nodes
      nodes.forEach((n) => {
        // Filter out nodes based on filter
        if (selectedTypeFilter !== 'all' && n.type !== selectedTypeFilter && n.type !== 'document') return;

        const isHighlighted = searchQuery && n.label.toLowerCase().includes(searchQuery.toLowerCase());
        const isSelected = selectedNode && selectedNode.id === n.id;
        const color = TYPE_COLORS[n.type] || TYPE_COLORS.unknown;

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();

        // Highlight selected/searched nodes
        if (isSelected || isHighlighted) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 15;
          ctx.shadowColor = color;
        } else {
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.4)';
          ctx.lineWidth = 1;
          ctx.shadowBlur = 0;
        }
        ctx.stroke();

        // Node Label
        if (n.type === 'document' || n.doc_count > 1 || isSelected || isHighlighted) {
          ctx.fillStyle = isSelected ? '#ffffff' : '#94a3b8';
          ctx.font = isSelected ? 'bold 10px Inter' : '9px Inter';
          ctx.textAlign = 'center';
          const cleanLabel = n.label.length > 18 ? n.label.slice(0, 16) + '..' : n.label;
          ctx.fillText(cleanLabel, n.x, n.y + n.radius + 12);
        }
      });

      ctx.restore();
      animationRef.current = requestAnimationFrame(runPhysicsAndDraw);
    };

    animationRef.current = requestAnimationFrame(runPhysicsAndDraw);
    return () => cancelAnimationFrame(animationRef.current);
  }, [graph, selectedNode, searchQuery, selectedTypeFilter]);

  // Handle Dragging / Panning
  const getCanvasMousePos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handleMouseDown = (e) => {
    const pos = getCanvasMousePos(e);
    // Convert screen coordinates to world coordinates (under transform zoom/pan)
    const zoom = transformRef.current.zoom;
    const px = (pos.x - transformRef.current.x) / zoom;
    const py = (pos.y - transformRef.current.y) / zoom;

    // Detect click node
    const clicked = nodesRef.current.find(n => {
      const dx = n.x - px;
      const dy = n.y - py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      return dist <= n.radius + 5;
    });

    if (clicked) {
      draggedNodeRef.current = clicked;
      setSelectedNode(clicked);
    } else {
      isDraggingRef.current = true;
      dragStartRef.current = { x: pos.x - transformRef.current.x, y: pos.y - transformRef.current.y };
    }
  };

  const handleMouseMove = (e) => {
    const pos = getCanvasMousePos(e);
    if (draggedNodeRef.current) {
      const zoom = transformRef.current.zoom;
      draggedNodeRef.current.x = (pos.x - transformRef.current.x) / zoom;
      draggedNodeRef.current.y = (pos.y - transformRef.current.y) / zoom;
    } else if (isDraggingRef.current) {
      transformRef.current.x = pos.x - dragStartRef.current.x;
      transformRef.current.y = pos.y - dragStartRef.current.y;
    }
  };

  const handleMouseUp = () => {
    draggedNodeRef.current = null;
    isDraggingRef.current = false;
  };

  const handleZoom = (factor) => {
    transformRef.current.zoom = Math.max(0.3, Math.min(3, transformRef.current.zoom * factor));
  };

  const handleZoomReset = () => {
    transformRef.current = { x: 0, y: 0, zoom: 1 };
  };

  const handleSelectNeighbor = (node) => {
    const fullNode = nodesRef.current.find(n => n.id === node.id);
    if (fullNode) {
      setSelectedNode(fullNode);
      // Pan camera to neighbor
      const canvas = canvasRef.current;
      if (canvas) {
        const w = canvas.offsetWidth;
        const h = canvas.offsetHeight;
        transformRef.current.x = w / 2 - fullNode.x * transformRef.current.zoom;
        transformRef.current.y = h / 2 - fullNode.y * transformRef.current.zoom;
      }
    }
  };

  const typeCounts = (graph?.nodes || []).reduce((acc, n) => {
    acc[n.type] = (acc[n.type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Network className="w-6 h-6 text-industrial-400" /> Knowledge Graph Explorer
          </h2>
          <p className="text-slate-400 mt-1">
            Dynamic entity relationship mapping derived from document indexing
          </p>
        </div>
        <button onClick={load} className="btn-secondary py-2 flex items-center gap-2 self-start">
          <RefreshCw className="w-4 h-4" /> Reset Layout
        </button>
      </div>

      {/* Control panel bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative">
          <input 
            type="text" 
            className="input-field py-2 text-sm pl-10" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tags, parameters, codes..."
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Type Filter */}
        <div>
          <select 
            value={selectedTypeFilter} 
            onChange={(e) => setSelectedTypeFilter(e.target.value)}
            className="input-field py-2 text-sm"
          >
            <option value="all">Show All Node Types</option>
            <option value="equipment">Centrifugal/Recip Equipment</option>
            <option value="regulatory_reference">Regulatory Guidelines</option>
            <option value="failure_mode">Failure Modes</option>
            <option value="process_parameter">Operating Parameters</option>
            <option value="procedure">SOP / WI Procedures</option>
            <option value="document">Source Documents</option>
          </select>
        </div>

        {/* Legend Quick Tips */}
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl px-4 py-2 flex items-center gap-2 text-xs text-slate-500 font-semibold uppercase">
          <HelpCircle className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <span>Tip: Drag nodes to position. Scroll to zoom. Click to traverse relationships.</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Interactive canvas graph */}
        <div className="lg:col-span-3 glass-panel border-slate-800/80 p-0 overflow-hidden relative group" style={{ height: '520px' }}>
          <canvas 
            ref={canvasRef} 
            className="w-full h-full cursor-grab active:cursor-grabbing" 
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          />
          
          {/* Zoom Controls overlays */}
          <div className="absolute bottom-4 left-4 flex flex-col gap-2 z-10 opacity-60 group-hover:opacity-100 transition-opacity">
            <button onClick={() => handleZoom(1.2)} className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-900"><ZoomIn className="w-4 h-4" /></button>
            <button onClick={() => handleZoom(0.8)} className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-900"><ZoomOut className="w-4 h-4" /></button>
            <button onClick={handleZoomReset} className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 flex items-center justify-center hover:bg-slate-900 text-[10px] font-bold">1:1</button>
          </div>
        </div>

        {/* Selected Node Connections Panel / List */}
        <div className="space-y-4">
          {selectedNode ? (
            <div className="glass-panel border-slate-800/80 p-5 space-y-4 animate-slide-up relative">
              <button 
                onClick={() => setSelectedNode(null)} 
                className="absolute right-4 top-4 text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
              
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest" style={{ color: TYPE_COLORS[selectedNode.type] || '#fff' }}>
                  {selectedNode.type.replace(/_/g, ' ')}
                </span>
                <h3 className="font-bold text-slate-100 mt-1 leading-tight">{selectedNode.label}</h3>
                {selectedNode.doc_count > 0 && (
                  <p className="text-xs text-slate-500 mt-1">Appears in {selectedNode.doc_count} source documents</p>
                )}
              </div>

              {selectedNode.type === 'equipment' && (
                <button 
                  onClick={() => navigate(`/asset-explorer?tag=${selectedNode.label}`)}
                  className="btn-primary w-full text-xs py-2 font-semibold"
                >
                  Inspect in Asset Explorer
                </button>
              )}

              <div className="border-t border-slate-800 pt-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Connected Entities ({connections.length})</h4>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {connections.map((neighbor, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectNeighbor(neighbor)}
                      className="w-full text-left text-xs bg-slate-950/40 hover:bg-slate-900/60 border border-slate-850 p-2.5 rounded-xl block transition-all duration-300 group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-200 truncate group-hover:text-industrial-300">{neighbor.label}</span>
                        <span className="text-[9px] font-semibold text-slate-500 capitalize">{neighbor.relation}</span>
                      </div>
                      <p className="text-[9px] uppercase font-semibold mt-1 tracking-wider" style={{ color: TYPE_COLORS[neighbor.type] || '#fff' }}>
                        {neighbor.type.replace(/_/g, ' ')}
                      </p>
                    </button>
                  ))}
                  {connections.length === 0 && <p className="text-xs text-slate-600">No relationships found.</p>}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel border-slate-800/80 p-5 text-center flex flex-col justify-center items-center h-48">
              <Network className="w-8 h-8 text-slate-800 mb-2" />
              <h4 className="text-xs font-bold text-slate-400">Entity Details Panel</h4>
              <p className="text-[10px] text-slate-500 mt-1">Click a node on the network graph to inspect its properties and connected nodes list.</p>
            </div>
          )}

          {/* Node categories list */}
          <div className="glass-panel border-slate-800/80">
            <h3 className="font-bold mb-3 text-xs uppercase tracking-wider text-slate-400">Legend</h3>
            <div className="space-y-2">
              {Object.entries(typeCounts).map(([type, count]) => (
                <div 
                  key={type} 
                  onClick={() => setSelectedTypeFilter(selectedTypeFilter === type ? 'all' : type)}
                  className={`flex items-center justify-between text-xs cursor-pointer p-1.5 rounded-lg border transition-colors ${selectedTypeFilter === type ? 'bg-industrial-600/10 border-industrial-500/20' : 'border-transparent hover:bg-slate-900/40'}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: TYPE_COLORS[type] || TYPE_COLORS.unknown }} />
                    <span className="text-slate-300 capitalize">{type.replace(/_/g, ' ')}</span>
                  </div>
                  <span className="text-slate-500 mono font-semibold">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

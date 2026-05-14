import React, { useState, useRef } from 'react';
import { X, MousePointer2, Square, Circle as CircleIcon, Triangle, PenTool, Upload, Download } from 'lucide-react';

type Tool = 'select' | 'rect' | 'circle' | 'polygon' | 'pen';

// PathPoint: anchor (x,y) + optional incoming and outgoing tangent handle.
// `inX/inY` are the position of the handle controlling the curve into this
// anchor (i.e. the `c2` in the previous segment), and `outX/outY` are the
// handle controlling the curve out of this anchor (the `c1` in the next
// segment). Storing both sides lets us mirror them on drag for smooth nodes.
interface PathPoint {
  x: number; y: number;
  inX?: number; inY?: number;
  outX?: number; outY?: number;
}

interface VectorShape {
  id: string;
  type: Tool;
  x: number; y: number; w: number; h: number;
  fill?: string; stroke?: string; strokeWidth?: number;
  radius?: number;
  points?: PathPoint[];
  closed?: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onPublish: (svg: string, name: string) => void;
}

export function VectorDrawModal({ open, onClose, onPublish }: Props) {
  const [tool, setTool] = useState<Tool>('select');
  const [shapes, setShapes] = useState<VectorShape[]>([]);
  const [name, setName] = useState('未命名图元');
  const [activePenId, setActivePenId] = useState<string | null>(null);
  const [editingPathId, setEditingPathId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  if (!open) return null;

  const VW = 800, VH = 520;
  const newId = () => `vs-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;
  const toLocal = (clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * VW, y: ((clientY - r.top) / r.height) * VH };
  };

  const updateShape = (id: string, patch: Partial<VectorShape>) => {
    setShapes(s => s.map(sh => sh.id === id ? { ...sh, ...patch } : sh));
  };
  const updatePoint = (id: string, idx: number, patch: Partial<PathPoint>) => {
    setShapes(s => s.map(sh => sh.id === id
      ? { ...sh, points: sh.points!.map((p,i) => i === idx ? { ...p, ...patch } : p) }
      : sh));
  };

  const onCanvasDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if ((e.target as Element).closest('[data-handle]')) return;
    const p = toLocal(e.clientX, e.clientY);

    if (tool === 'rect' || tool === 'circle') {
      const id = newId();
      const w = 80, h = 80;
      setShapes(s => [...s, {
        id, type: tool,
        x: p.x - w/2, y: p.y - h/2, w, h,
        fill: 'rgba(22,119,255,0.2)', stroke: '#4a9eff', strokeWidth: 2,
        radius: tool === 'rect' ? 4 : 0,
      }]);
      setSelectedId(id);
      setTool('select');
      return;
    }
    if (tool === 'polygon') {
      const id = newId();
      setShapes(s => [...s, {
        id, type: 'polygon',
        x: p.x - 60, y: p.y - 60, w: 120, h: 120,
        fill: 'rgba(22,119,255,0.2)', stroke: '#4a9eff', strokeWidth: 2,
        points: [
          { x: 60, y:  0 }, { x:115, y: 40 }, { x: 95, y:115 },
          { x: 25, y:115 }, { x:  5, y: 40 },
        ],
        closed: true,
      }]);
      setSelectedId(id);
      setTool('select');
      return;
    }
    if (tool === 'pen') {
      // Add anchor; if the user drags from this point, set both in/out handles
      // (mirrored) for a smooth bezier node.
      let id = activePenId;
      let pendingIdx = 0;
      if (!id) {
        id = newId();
        setShapes(s => [...s, {
          id: id!, type: 'pen',
          x: 0, y: 0, w: VW, h: VH,
          fill: 'none', stroke: '#4a9eff', strokeWidth: 2,
          points: [{ x: p.x, y: p.y }],
        }]);
        setActivePenId(id);
        pendingIdx = 0;
      } else {
        let nextIdx = 0;
        setShapes(s => s.map(sh => {
          if (sh.id !== id) return sh;
          nextIdx = sh.points!.length;
          return { ...sh, points: [...sh.points!, { x: p.x, y: p.y }] };
        }));
        pendingIdx = nextIdx;
      }
      // Drag-to-set-handle on this anchor.
      const startX = p.x, startY = p.y;
      const onMove = (ev: MouseEvent) => {
        const q = toLocal(ev.clientX, ev.clientY);
        const dx = q.x - startX, dy = q.y - startY;
        if (Math.hypot(dx, dy) < 3) return;
        updatePoint(id!, pendingIdx, {
          outX: startX + dx, outY: startY + dy,
          inX:  startX - dx, inY:  startY - dy,
        });
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return;
    }
    // select tool: clicking blank canvas clears selection
    setSelectedId(null);
  };

  const onCanvasDouble = () => {
    if (activePenId) setActivePenId(null);
  };

  const startMove = (e: React.MouseEvent, sh: VectorShape) => {
    if (tool !== 'select') return;
    e.stopPropagation();
    setSelectedId(sh.id);
    const start = toLocal(e.clientX, e.clientY);
    const ox = sh.x, oy = sh.y;
    const onM = (ev: MouseEvent) => {
      const q = toLocal(ev.clientX, ev.clientY);
      updateShape(sh.id, { x: ox + (q.x - start.x), y: oy + (q.y - start.y) });
    };
    const onU = () => {
      window.removeEventListener('mousemove', onM);
      window.removeEventListener('mouseup', onU);
    };
    window.addEventListener('mousemove', onM);
    window.addEventListener('mouseup', onU);
  };

  const dragHandle = (
    e: React.MouseEvent,
    shId: string, idx: number,
    field: 'anchor' | 'in' | 'out',
  ) => {
    e.stopPropagation();
    const start = toLocal(e.clientX, e.clientY);
    const sh = shapes.find(x => x.id === shId);
    const pt = sh?.points?.[idx];
    if (!pt) return;
    const ox = field === 'anchor' ? pt.x : field === 'in' ? (pt.inX ?? pt.x) : (pt.outX ?? pt.x);
    const oy = field === 'anchor' ? pt.y : field === 'in' ? (pt.inY ?? pt.y) : (pt.outY ?? pt.y);
    const onM = (ev: MouseEvent) => {
      const q = toLocal(ev.clientX, ev.clientY);
      const nx = ox + (q.x - start.x), ny = oy + (q.y - start.y);
      if (field === 'anchor') {
        const dx = nx - pt.x, dy = ny - pt.y;
        const patch: Partial<PathPoint> = { x: nx, y: ny };
        if (pt.inX !== undefined)  { patch.inX  = pt.inX  + dx; patch.inY  = (pt.inY  ?? 0) + dy; }
        if (pt.outX !== undefined) { patch.outX = pt.outX + dx; patch.outY = (pt.outY ?? 0) + dy; }
        updatePoint(shId, idx, patch);
      } else if (field === 'in') {
        // Mirror the in handle across the anchor to keep nodes smooth.
        const mx = pt.x - (nx - pt.x), my = pt.y - (ny - pt.y);
        updatePoint(shId, idx, { inX: nx, inY: ny, outX: mx, outY: my });
      } else {
        const mx = pt.x - (nx - pt.x), my = pt.y - (ny - pt.y);
        updatePoint(shId, idx, { outX: nx, outY: ny, inX: mx, inY: my });
      }
    };
    const onU = () => {
      window.removeEventListener('mousemove', onM);
      window.removeEventListener('mouseup', onU);
    };
    window.addEventListener('mousemove', onM);
    window.addEventListener('mouseup', onU);
  };

  const buildPathD = (pts: PathPoint[], closed?: boolean): string => {
    if (pts.length === 0) return '';
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i-1], cur = pts[i];
      const c1x = prev.outX, c1y = prev.outY;
      const c2x = cur.inX,   c2y = cur.inY;
      if (c1x !== undefined || c2x !== undefined) {
        d += ` C${c1x ?? prev.x} ${c1y ?? prev.y} ${c2x ?? cur.x} ${c2y ?? cur.y} ${cur.x} ${cur.y}`;
      } else {
        d += ` L${cur.x} ${cur.y}`;
      }
    }
    if (closed) d += ' Z';
    return d;
  };

  const serializeSvg = (): string => {
    const body = shapes.map(sh => {
      if (sh.type === 'rect')   return `<rect x="${sh.x}" y="${sh.y}" width="${sh.w}" height="${sh.h}" rx="${sh.radius||0}" fill="${sh.fill}" stroke="${sh.stroke}" stroke-width="${sh.strokeWidth}"/>`;
      if (sh.type === 'circle') return `<ellipse cx="${sh.x+sh.w/2}" cy="${sh.y+sh.h/2}" rx="${sh.w/2}" ry="${sh.h/2}" fill="${sh.fill}" stroke="${sh.stroke}" stroke-width="${sh.strokeWidth}"/>`;
      if (sh.type === 'polygon' && sh.points) return `<polygon transform="translate(${sh.x} ${sh.y})" points="${sh.points.map(p=>`${p.x},${p.y}`).join(' ')}" fill="${sh.fill}" stroke="${sh.stroke}" stroke-width="${sh.strokeWidth}"/>`;
      if (sh.type === 'pen' && sh.points) {
        const d = buildPathD(sh.points, sh.closed);
        return `<path d="${d}" fill="${sh.fill}" stroke="${sh.stroke}" stroke-width="${sh.strokeWidth}"/>`;
      }
      return '';
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}">${body}</svg>`;
  };

  const handleExport = () => {
    const svg = serializeSvg();
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${name}.svg`; a.click();
    URL.revokeObjectURL(url);
  };

  const tools: { k: Tool; label: string; Icon: any }[] = [
    { k:'select',  label:'选择',   Icon: MousePointer2 },
    { k:'rect',    label:'矩形',   Icon: Square },
    { k:'circle',  label:'圆形',   Icon: CircleIcon },
    { k:'polygon', label:'多边形', Icon: Triangle },
    { k:'pen',     label:'钢笔',   Icon: PenTool },
  ];

  const selected = shapes.find(s => s.id === selectedId);

  return (
    <div className="fixed inset-0 z-[1000] bg-black/60 flex items-center justify-center" onClick={onClose}>
      <div className="bg-[#0e1d38] border border-[#1a3a6e] rounded-lg shadow-2xl w-[1180px] h-[680px] flex flex-col" onClick={e=>e.stopPropagation()}>
        <div className="h-11 shrink-0 flex items-center justify-between px-4 border-b border-[#1a3a6e]">
          <div className="flex items-center gap-3">
            <span className="text-sm text-[#c8dcf8]">矢量图绘制</span>
            <input value={name} onChange={e=>setName(e.target.value)}
              className="bg-[#03142d] border border-[#1a3a6e] rounded px-2 h-7 text-xs text-[#c8dcf8] outline-none focus:border-[#1677ff]"/>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={()=>onPublish(serializeSvg(), name)}
              className="h-7 px-3 rounded bg-[#1677ff] text-white text-xs flex items-center gap-1 hover:bg-[#4a9eff]">
              <Upload className="w-3.5 h-3.5"/> 平台发布
            </button>
            <button onClick={handleExport}
              className="h-7 px-3 rounded bg-[#1a3a6e] text-[#c8dcf8] text-xs flex items-center gap-1 hover:bg-[#1677ff]/30">
              <Download className="w-3.5 h-3.5"/> 导出 SVG
            </button>
            <button onClick={onClose} className="w-7 h-7 rounded hover:bg-[#1677ff]/15 text-[#8ba8c8] flex items-center justify-center">
              <X className="w-4 h-4"/>
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <aside className="w-12 shrink-0 border-r border-[#1a3a6e] flex flex-col items-center py-2 gap-1 bg-[#071629]">
            {tools.map(t => (
              <button key={t.k} title={t.label} onClick={()=>{ setTool(t.k); setActivePenId(null); }}
                className={`w-9 h-9 rounded flex items-center justify-center transition-all
                  ${tool===t.k?'bg-[#1677ff]/25 text-[#4a9eff]':'text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10'}`}>
                <t.Icon className="w-4 h-4"/>
              </button>
            ))}
          </aside>

          <main className="flex-1 p-4 overflow-auto bg-[#071629] flex items-center justify-center">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VW} ${VH}`}
              width="100%" height="100%"
              className="bg-[#03142d] border border-[#1a3a6e] rounded"
              style={{ maxWidth: VW, maxHeight: VH, cursor: tool === 'pen' ? 'crosshair' : 'default' }}
              onMouseDown={onCanvasDown}
              onDoubleClick={onCanvasDouble}
            >
              {shapes.map(sh => {
                const isPenEditing = sh.type === 'pen' && (sh.id === activePenId || sh.id === editingPathId);
                return (
                  <g key={sh.id}
                     onMouseDown={e => startMove(e, sh)}
                     onDoubleClick={e => {
                       e.stopPropagation();
                       if (sh.type === 'pen') setEditingPathId(p => p === sh.id ? null : sh.id);
                     }}>
                    {sh.type === 'rect' && (
                      <rect x={sh.x} y={sh.y} width={sh.w} height={sh.h} rx={sh.radius}
                        fill={sh.fill} stroke={sh.stroke} strokeWidth={sh.strokeWidth}
                        style={{ outline: selectedId === sh.id ? '1px dashed #22d3ee' : undefined }}/>
                    )}
                    {sh.type === 'circle' && (
                      <ellipse cx={sh.x+sh.w/2} cy={sh.y+sh.h/2} rx={sh.w/2} ry={sh.h/2}
                        fill={sh.fill} stroke={sh.stroke} strokeWidth={sh.strokeWidth}/>
                    )}
                    {sh.type === 'polygon' && sh.points && (
                      <polygon transform={`translate(${sh.x} ${sh.y})`}
                        points={sh.points.map(p=>`${p.x},${p.y}`).join(' ')}
                        fill={sh.fill} stroke={sh.stroke} strokeWidth={sh.strokeWidth}/>
                    )}
                    {sh.type === 'pen' && sh.points && (
                      <>
                        <path d={buildPathD(sh.points, sh.closed)} fill={sh.fill} stroke={sh.stroke} strokeWidth={sh.strokeWidth}/>
                        {isPenEditing && sh.points.map((p, i) => (
                          <g key={i}>
                            {p.inX !== undefined && (
                              <>
                                <line x1={p.x} y1={p.y} x2={p.inX} y2={p.inY} stroke="#22d3ee" strokeWidth={1} strokeDasharray="2 2"/>
                                <circle data-handle cx={p.inX} cy={p.inY} r={4} fill="#22d3ee"
                                  style={{ cursor: 'pointer' }}
                                  onMouseDown={e => dragHandle(e, sh.id, i, 'in')}/>
                              </>
                            )}
                            {p.outX !== undefined && (
                              <>
                                <line x1={p.x} y1={p.y} x2={p.outX} y2={p.outY} stroke="#22d3ee" strokeWidth={1} strokeDasharray="2 2"/>
                                <circle data-handle cx={p.outX} cy={p.outY} r={4} fill="#22d3ee"
                                  style={{ cursor: 'pointer' }}
                                  onMouseDown={e => dragHandle(e, sh.id, i, 'out')}/>
                              </>
                            )}
                            <rect data-handle x={p.x-4} y={p.y-4} width={8} height={8} fill="#1677ff" stroke="#fff" strokeWidth={1.5}
                              style={{ cursor: 'move' }}
                              onMouseDown={e => dragHandle(e, sh.id, i, 'anchor')}/>
                          </g>
                        ))}
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
          </main>

          <aside className="w-[220px] shrink-0 border-l border-[#1a3a6e] bg-[#0a1830] p-3 overflow-y-auto scrollbar-thin space-y-3">
            <div className="text-[10px] text-[#4a6a96] tracking-wider">属性</div>
            {!selected && <div className="text-[11px] text-[#4a6a96]">选择一个图形以编辑属性</div>}
            {selected && (
              <>
                <div>
                  <div className="text-[10px] text-[#4a6a96] mb-1">类型</div>
                  <div className="text-[11px] text-[#c8dcf8]">{selected.type}</div>
                </div>
                {selected.type === 'rect' && (
                  <div>
                    <div className="text-[10px] text-[#4a6a96] mb-1">圆角 ({selected.radius ?? 0}px)</div>
                    <input type="range" min={0} max={Math.min(selected.w, selected.h) / 2} value={selected.radius ?? 0}
                      onChange={e => updateShape(selected.id, { radius: Number(e.target.value) })}
                      className="w-full accent-[#1677ff]"/>
                  </div>
                )}
                <div>
                  <div className="text-[10px] text-[#4a6a96] mb-1">填充</div>
                  <input type="text" value={selected.fill ?? ''} onChange={e => updateShape(selected.id, { fill: e.target.value })}
                    className="w-full px-2 h-7 text-[11px] rounded bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] outline-none focus:border-[#1677ff]"/>
                </div>
                <div>
                  <div className="text-[10px] text-[#4a6a96] mb-1">描边</div>
                  <input type="text" value={selected.stroke ?? ''} onChange={e => updateShape(selected.id, { stroke: e.target.value })}
                    className="w-full px-2 h-7 text-[11px] rounded bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] outline-none focus:border-[#1677ff]"/>
                </div>
                <div>
                  <div className="text-[10px] text-[#4a6a96] mb-1">线宽 ({selected.strokeWidth ?? 1}px)</div>
                  <input type="range" min={0} max={12} value={selected.strokeWidth ?? 1}
                    onChange={e => updateShape(selected.id, { strokeWidth: Number(e.target.value) })}
                    className="w-full accent-[#1677ff]"/>
                </div>
                {selected.type === 'pen' && (
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="pen-closed" checked={!!selected.closed}
                      onChange={e => updateShape(selected.id, { closed: e.target.checked })}/>
                    <label htmlFor="pen-closed" className="text-[11px] text-[#c8dcf8]">闭合路径</label>
                  </div>
                )}
                <button onClick={() => { setShapes(s => s.filter(x => x.id !== selected.id)); setSelectedId(null); }}
                  className="w-full h-7 rounded text-[11px] text-[#ef4444] border border-[#ef4444]/30 hover:bg-[#ef4444]/10">
                  删除图形
                </button>
              </>
            )}
          </aside>
        </div>

        <div className="h-9 shrink-0 flex items-center justify-between px-4 border-t border-[#1a3a6e] text-[10px] text-[#4a6a96]">
          <span>钢笔: 单击加节点 · 按住拖拽设置贝塞尔切线 · 双击 path 进入节点编辑</span>
          <span>{shapes.length} 个图形</span>
        </div>
      </div>
    </div>
  );
}

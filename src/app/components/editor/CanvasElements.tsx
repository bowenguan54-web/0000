import { useState } from 'react';
import { Smile, Star, X, Layers2 } from 'lucide-react';
import type { CanvasElement } from './editorTypes';
import type { CustomComponentMeta } from '../customComponentStore';

// ── Small UI Helpers ──────────────────────────────────────────

export function UnitInput({ v, unit, on, wide }: { v: number; unit: string; on: (n: number) => void; wide?: boolean }) {
  return (
    <div className="relative">
      <input type="number" value={v} onChange={e => on(Number(e.target.value))}
        className={`w-full px-2 ${wide ? 'pr-6' : 'pr-5'} h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]`} />
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{unit}</span>
    </div>
  );
}

export function NumStepper({ v, on }: { v: number; on: (n: number) => void }) {
  return (
    <div className="flex items-center border border-[#1a3a6e] rounded h-7 bg-[#03142d]">
      <button onClick={() => on(Math.max(0, v - 1))} className="px-1.5 h-full text-[#8ba8c8] hover:text-[#4a9eff]">−</button>
      <input type="number" value={v} onChange={e => on(Number(e.target.value))}
        className="w-10 h-full bg-transparent text-xs text-center text-[#e8f4ff] outline-none" />
      <button onClick={() => on(v + 1)} className="px-1.5 h-full text-[#8ba8c8] hover:text-[#4a9eff]">+</button>
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)}
      className={`relative w-9 h-5 rounded-full transition-all ${on ? 'bg-[#1677ff]' : 'bg-[#1a3a6e]'}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${on ? 'left-4' : 'left-0.5'}`} />
    </button>
  );
}

export function RowField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-[11px] text-[#4a6a96] w-12 shrink-0 pt-1.5">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

export function SliderField({ label, min, max, step, v, on }: { label: string; min: number; max: number; step?: number; v: number; on: (n: number) => void }) {
  return (
    <div>
      <input type="range" min={min} max={max} step={step || 1} value={v} onChange={e => on(Number(e.target.value))} className="w-full accent-[#1677ff]" />
      <div className="flex items-center mt-1">
        <NumStepper v={v} on={on} />
      </div>
      <div className="text-[10px] text-[#4a6a96] mt-0.5 text-center">{label}</div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-2">
      <div className="text-[11px] text-[#8ba8c8] mb-1">{label}</div>
      {children}
    </div>
  );
}

export function NumInput({ v, on }: { v: number; on: (n: number) => void }) {
  return (
    <input type="number" value={v} onChange={e => on(Number(e.target.value))}
      className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
  );
}

// ── Component tile glyphs ─────────────────────────────────────

export function SubtypeTileGlyph({ subtype }: { subtype: string }) {
  const c = '#4a9eff';
  if (subtype === 'plain-text') return <span className="text-[10px]" style={{ color: c }}>Aa 文本</span>;
  if (subtype === 'gradient-text') return <span className="text-[11px]" style={{ background: 'linear-gradient(90deg,#4a9eff,#a855f7,#22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>渐变 Aa</span>;
  if (subtype === 'marquee-text') return <span className="text-[10px] text-[#22d3ee]">→ 弹幕</span>;
  if (subtype === 'info-combo') return <span className="text-[10px] text-[#c8dcf8]">📊 组合</span>;
  if (subtype === 'carousel-list') return <span className="text-[10px] text-[#4a9eff]">⇆ 轮播</span>;
  if (subtype === 'basic-list') return <span className="text-[10px] text-[#c8dcf8]">≡ 列表</span>;
  if (subtype.startsWith('input-')) return <span className="text-[10px] text-[#c8dcf8]">▭ 输入</span>;
  if (subtype === 'select-dropdown') return <span className="text-[10px] text-[#c8dcf8]">▼ 下拉</span>;
  if (subtype === 'select-radio') return <span className="text-[10px] text-[#c8dcf8]">◉ 单选</span>;
  if (subtype === 'select-checkbox') return <span className="text-[10px] text-[#c8dcf8]">☑ 多选</span>;
  if (subtype === 'select-switch') return <span className="text-[10px] text-[#c8dcf8]">⏻ 开关</span>;
  if (subtype === 'select-slider') return <span className="text-[10px] text-[#c8dcf8]">━●━ 滑块</span>;
  if (subtype === 'trigger-tabs') return <span className="text-[10px] text-[#c8dcf8]">▤ 标签</span>;
  if (subtype === 'trigger-pager') return <span className="text-[10px] text-[#c8dcf8]">‹ 1 ›</span>;
  if (subtype === 'trigger-button') return <span className="text-[10px] text-white px-2 py-0.5 rounded bg-[#1677ff]">按钮</span>;
  if (subtype === 'display-label') return <span className="text-[10px] text-[#c8dcf8]">🏷 标签</span>;
  if (subtype === 'display-flipper') return <span className="text-[10px] text-[#4a9eff] font-mono">0|1|2</span>;
  if (subtype === 'display-progress') return <div className="w-3/4 h-1.5 rounded-full bg-[#03142d]"><div className="h-full rounded-full bg-gradient-to-r from-[#1677ff] to-[#4a9eff]" style={{ width: '60%' }} /></div>;
  return <span className="text-[10px] text-[#8ba8c8]">{subtype}</span>;
}

export function ComponentTile({ item, onSidebarDragStart }: {
  item: { name: string; subtype: string };
  onSidebarDragStart: (e: React.DragEvent, payload: any) => void;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="text-[9px] text-[#8ba8c8] truncate text-center">{item.name}</div>
      <div
        draggable
        onDragStart={(e) => onSidebarDragStart(e, { type: 'text', name: item.name, subtype: item.subtype })}
        className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center cursor-grab hover:border-[#1677ff] hover:bg-[#1677ff]/10 transition-all overflow-hidden"
        title={item.name}
      >
        <SubtypeTileGlyph subtype={item.subtype} />
      </div>
    </div>
  );
}

// ── Chart Sidebar Thumbnail ───────────────────────────────────

export function ChartSidebarThumb({ name }: { name: string }) {
  const n = name;
  if (n.includes('柱状') || n.includes('横向')) {
    const bars = [40, 65, 30, 80, 55, 70];
    const isH = n.includes('横向');
    return (
      <div className="flex-1 flex gap-px px-0.5 items-end">
        {isH
          ? <div className="flex-1 flex flex-col justify-around gap-px py-0.5">
              {bars.map((w, i) => (
                <div key={i} className="h-2 rounded-r-sm bg-gradient-to-r from-[#1677ff] to-[#4a9eff]" style={{ width: `${w}%` }} />
              ))}
            </div>
          : bars.map((h, i) => (
              <div key={i} className="flex-1 rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${h}%` }} />
            ))
        }
      </div>
    );
  }
  if (n.includes('折线') || n.includes('平滑') || n.includes('面积')) {
    const pts = [70, 45, 60, 30, 80, 55, 75, 40];
    const w = 60; const h = 34;
    const xs = pts.map((_, i) => (i / (pts.length - 1)) * w);
    const ys = pts.map(p => h - (p / 100) * h);
    const polyline = xs.map((x, i) => `${x},${ys[i]}`).join(' ');
    const area = `${xs[0]},${h} ${polyline} ${xs[xs.length - 1]},${h}`;
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          {n.includes('面积') && <polygon points={area} fill="url(#aGrad)" />}
          <polyline points={polyline} fill="none" stroke="#4a9eff" strokeWidth="1.5" strokeLinejoin="round" />
          <defs>
            <linearGradient id="aGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1677ff" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1677ff" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  }
  if (n.includes('饼图') || n.includes('玫瑰') || n.includes('环形')) {
    const colors = ['#1677ff', '#06b6d4', '#a855f7', '#22c55e'];
    const slices = [0.35, 0.25, 0.22, 0.18];
    let start = -Math.PI / 2;
    const cx = 20, cy = 18, r = n.includes('环形') ? 12 : 14;
    const paths = slices.map((s, i) => {
      const end = start + s * 2 * Math.PI;
      const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
      const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
      const lg = s > 0.5 ? 1 : 0;
      const d = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${lg},1 ${x2},${y2} Z`;
      start = end;
      return <path key={i} d={d} fill={colors[i]} opacity="0.85" />;
    });
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="40" height="36" viewBox="0 0 40 36">
          {paths}
          {n.includes('环形') && <circle cx={cx} cy={cy} r={6} fill="#0a1f3e" />}
        </svg>
      </div>
    );
  }
  if (n === '散点图') {
    const dots = [[10,25],[22,12],[35,28],[18,8],[45,18],[30,5],[40,30],[15,20]];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          {dots.map(([x,y],i) => <circle key={i} cx={x} cy={y} r="2.5" fill="#4a9eff" opacity="0.8" />)}
        </svg>
      </div>
    );
  }
  if (n === '气泡图') {
    const bubbles = [[12,18,6],[28,10,9],[45,22,5],[20,28,7],[38,8,4]];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          {bubbles.map(([x,y,r],i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#4a9eff" opacity="0.5" stroke="#4a9eff" strokeWidth="1" />
          ))}
        </svg>
      </div>
    );
  }
  if (n === '地标图') {
    return (
      <div className="flex-1 flex items-center justify-center relative">
        <svg width="60" height="36" viewBox="0 0 60 36">
          <rect width="60" height="36" rx="2" fill="#0a2040" />
          {[10,20,30,40,50].map(x => <line key={x} x1={x} y1={0} x2={x} y2={36} stroke="#1a3a6e" strokeWidth="0.5" />)}
          {[9,18,27].map(y => <line key={y} x1={0} y1={y} x2={60} y2={y} stroke="#1a3a6e" strokeWidth="0.5" />)}
          {[[15,20],[35,12],[48,24],[22,8]].map(([x,y],i) => (
            <g key={i} transform={`translate(${x},${y})`}>
              <path d="M0-5 C-3-5,-4-1,-4,1 A4,4 0 0,0 4,1 C4,-1,3,-5,0,-5Z" fill={i===0?'#1677ff':'#06b6d4'} />
              <circle cx={0} cy={1} r="1.5" fill="#0a1f3e" />
            </g>
          ))}
        </svg>
      </div>
    );
  }
  if (n === '热力图') {
    const heatData = [
      [0,0,0.2],[1,0,0.7],[2,0,0.4],[3,0,0.9],[4,0,0.5],
      [0,1,0.8],[1,1,0.3],[2,1,1.0],[3,1,0.6],[4,1,0.2],
      [0,2,0.5],[1,2,0.9],[2,2,0.4],[3,2,0.7],[4,2,0.3],
    ];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="55" height="30" viewBox="0 0 55 30">
          {heatData.map(([col, row, v], i) => {
            const r = Math.round(22 + v * 220);
            const g = Math.round(114 - v * 90);
            const b = Math.round(255 - v * 200);
            return <rect key={i} x={col*11} y={row*10} width={10} height={9} rx="1" fill={`rgb(${r},${g},${b})`} opacity="0.85" />;
          })}
        </svg>
      </div>
    );
  }
  if (n === '区域图') {
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="56" height="34" viewBox="0 0 56 34">
          <rect width="56" height="34" rx="2" fill="#0a2040" />
          <path d="M4,8 L20,4 L34,10 L28,20 L14,22 Z" fill="#1677ff" opacity="0.7" />
          <path d="M28,20 L34,10 L50,14 L48,28 L32,30 Z" fill="#06b6d4" opacity="0.6" />
          <path d="M4,8 L14,22 L10,30 L2,26 Z" fill="#a855f7" opacity="0.5" />
          <path d="M14,22 L28,20 L32,30 L10,30 Z" fill="#22c55e" opacity="0.5" />
        </svg>
      </div>
    );
  }
  if (n === '轨迹图') {
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          <rect width="60" height="34" rx="2" fill="#0a2040" />
          <polyline points="5,28 12,18 22,22 30,10 40,15 52,6" fill="none" stroke="#4a9eff" strokeWidth="1.5" strokeLinejoin="round" strokeDasharray="3,1.5" />
          {[[5,28],[12,18],[22,22],[30,10],[40,15],[52,6]].map(([x,y],i) => (
            <circle key={i} cx={x} cy={y} r={i===5?3:2} fill={i===5?'#22c55e':'#4a9eff'} />
          ))}
        </svg>
      </div>
    );
  }
  if (n === '关系图') {
    const nodes = [[30,18],[12,10],[48,10],[10,28],[50,28],[30,4]];
    const edges = [[0,1],[0,2],[0,3],[0,4],[0,5],[1,3],[2,4]];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="36" viewBox="0 0 60 36">
          {edges.map(([a,b],i) => (
            <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]}
              stroke="#1677ff" strokeWidth="0.8" opacity="0.5" />
          ))}
          {nodes.map(([x,y],i) => (
            <circle key={i} cx={x} cy={y} r={i===0?4:2.5}
              fill={i===0?'#1677ff':i<3?'#06b6d4':'#a855f7'} />
          ))}
        </svg>
      </div>
    );
  }
  return (
    <div className="flex-1 flex items-end gap-px px-0.5">
      {[40, 60, 30, 80, 55, 70, 45].map((h, i) => (
        <div key={i} className="flex-1 rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

// ── Canvas Chart Visualization ────────────────────────────────

export function CanvasChartViz({ name }: { name: string }) {
  const n = name;

  if (n.includes('横向')) {
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 flex flex-col justify-around gap-1">
          {[55, 80, 40, 90, 65, 70].map((w, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className="text-[9px] text-[#4a6a96] w-4 shrink-0">{['A','B','C','D','E','F'][i]}</div>
              <div className="flex-1 h-3 rounded-sm bg-[#03142d] overflow-hidden">
                <div className="h-full rounded-sm bg-gradient-to-r from-[#1677ff] to-[#4a9eff]" style={{ width: `${w}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (n.includes('柱状')) {
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 flex items-end gap-1">
          {(n.includes('堆叠')
            ? [[40,20],[30,35],[55,15],[70,10],[45,30],[60,20],[35,25],[50,15]]
            : [40, 65, 35, 80, 55, 75, 45, 90]
          ).map((v, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end gap-px" style={{ height: '100%' }}>
              {Array.isArray(v)
                ? <>
                    <div className="rounded-sm bg-gradient-to-t from-[#06b6d4] to-[#22c55e]" style={{ height: `${v[1]}%` }} />
                    <div className="rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${v[0]}%` }} />
                  </>
                : <div className="rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${v}%` }} />
              }
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (n.includes('折线') || n.includes('平滑') || n.includes('面积')) {
    const pts = [55, 70, 40, 85, 60, 75, 45, 90, 65, 50];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
            <defs>
              <linearGradient id="lcg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1677ff" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#1677ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {n.includes('面积') && (
              <polygon
                points={`0,100 ${pts.map((v,i) => `${(i/(pts.length-1))*100},${100-v}`).join(' ')} 100,100`}
                fill="url(#lcg)"
              />
            )}
            <polyline
              points={pts.map((v,i) => `${(i/(pts.length-1))*100},${100-v}`).join(' ')}
              fill="none" stroke="#4a9eff" strokeWidth="2" strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }
  if (n.includes('饼图') || n.includes('玫瑰') || n.includes('环形')) {
    const colors = ['#1677ff','#06b6d4','#a855f7','#22c55e','#faad14'];
    const slices = [0.32, 0.22, 0.18, 0.16, 0.12];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 flex items-center justify-center gap-3">
          <svg viewBox="0 0 100 100" className="h-full max-h-24 w-auto">
            {(() => {
              let start = -Math.PI / 2;
              const cx = 50, cy = 50, r = n.includes('环形') ? 36 : 42;
              return slices.map((s, i) => {
                const end = start + s * 2 * Math.PI;
                const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
                const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
                const d = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${s > 0.5 ? 1 : 0},1 ${x2},${y2} Z`;
                start = end;
                return <path key={i} d={d} fill={colors[i]} opacity="0.85" />;
              });
            })()}
            {n.includes('环形') && <circle cx={50} cy={50} r={20} fill="#0a1f3e" />}
          </svg>
          <div className="flex flex-col gap-1">
            {['1月','2月','3月','4月','5月'].map((l, i) => (
              <div key={i} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: colors[i] }} />
                <span className="text-[9px] text-[#8ba8c8]">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (n === '散点图') {
    const dots = [[15,30],[25,65],[40,25],[55,75],[70,40],[85,60],[60,20],[30,80],[75,50],[45,55]];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {dots.map(([x,y],i) => <circle key={i} cx={x} cy={y} r="3" fill="#4a9eff" opacity="0.75" />)}
          </svg>
        </div>
      </div>
    );
  }
  if (n === '气泡图') {
    const bubbles = [[20,60,8],[40,30,12],[65,70,6],[80,40,10],[30,80,5],[55,20,9]];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {bubbles.map(([x,y,r],i) => (
              <circle key={i} cx={x} cy={y} r={r} fill="#4a9eff" opacity="0.45" stroke="#4a9eff" strokeWidth="1" />
            ))}
          </svg>
        </div>
      </div>
    );
  }
  if (n === '关系图') {
    const nodes = [[50,50],[20,25],[80,25],[15,65],[85,65],[50,15],[30,80]];
    const edges = [[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[2,4],[3,6],[1,3]];
    const colors = ['#1677ff','#06b6d4','#a855f7','#22c55e','#faad14','#ec4899','#06b6d4'];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 100">
            {edges.map(([a,b],i) => (
              <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]}
                stroke="#1677ff" strokeWidth="1" opacity="0.35" />
            ))}
            {nodes.map(([x,y],i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={i===0?8:4} fill={colors[i % colors.length]} opacity="0.85" />
                {i===0 && <circle cx={x} cy={y} r={14} fill="#1677ff" opacity="0.1" />}
              </g>
            ))}
          </svg>
        </div>
      </div>
    );
  }
  if (n.includes('树图')) {
    const m = n.match(/树图(\d)/);
    const idx = m ? Number(m[1]) : 1;
    const orientation: 'vertical' | 'horizontal' = (idx === 3 || idx === 5) ? 'horizontal' : 'vertical';
    return <TreeChartViz name={n} orientation={orientation} />;
  }
  return (
    <div className="w-full h-full p-3 flex flex-col">
      <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
      <div className="flex-1 flex items-end gap-1">
        {[40, 65, 35, 80, 55, 75, 45, 90, 60, 50].map((h, i) => (
          <div key={i} className="flex-1 rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

// ── Tree Chart ────────────────────────────────────────────────

interface TreeNodeData { id: string; label: string; children?: TreeNodeData[]; }
const SAMPLE_TREE: TreeNodeData = {
  id: 'root', label: '加气站集团',
  children: [
    { id: 'a', label: '运营中心', children: [
      { id: 'a1', label: '调度组', children: [{ id: 'a1a', label: '一班' }, { id: 'a1b', label: '二班' }] },
      { id: 'a2', label: '客服组' },
    ]},
    { id: 'b', label: '设备中心', children: [
      { id: 'b1', label: '加气区', children: [{ id: 'b1a', label: '加气机A' }, { id: 'b1b', label: '加气机B' }] },
      { id: 'b2', label: '储罐区', children: [{ id: 'b2a', label: 'LNG罐' }, { id: 'b2b', label: 'CNG罐' }] },
    ]},
    { id: 'c', label: '安全中心', children: [
      { id: 'c1', label: '巡检' }, { id: 'c2', label: '应急' },
    ]},
  ],
};

export function TreeChartViz({
  name, orientation = 'vertical', data = SAMPLE_TREE,
}: { name: string; orientation?: 'vertical' | 'horizontal'; data?: TreeNodeData }) {
  const collectIdsByDepth = (node: TreeNodeData, depth: number, acc: string[]) => {
    if (depth < 2 && node.children) acc.push(node.id);
    (node.children ?? []).forEach(c => collectIdsByDepth(c, depth + 1, acc));
    return acc;
  };
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(collectIdsByDepth(data, 0, [])));
  const toggle = (id: string) => setExpanded(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  type Pos = { id: string; label: string; depth: number; col: number; parent?: string; hasChildren: boolean; isOpen: boolean; };
  const positioned: Pos[] = [];
  let cursor = 0;
  const visit = (node: TreeNodeData, depth: number, parent?: string): number => {
    const open = expanded.has(node.id);
    const hasChildren = !!(node.children && node.children.length > 0);
    if (hasChildren && open) {
      const childCols: number[] = [];
      for (const c of node.children!) childCols.push(visit(c, depth + 1, node.id));
      const col = (childCols[0] + childCols[childCols.length - 1]) / 2;
      positioned.push({ id: node.id, label: node.label, depth, col, parent, hasChildren, isOpen: open });
      return col;
    } else {
      const col = cursor++;
      positioned.push({ id: node.id, label: node.label, depth, col, parent, hasChildren, isOpen: open });
      return col;
    }
  };
  visit(data, 0);

  const maxDepth = Math.max(...positioned.map(p => p.depth));
  const maxCol = Math.max(0, cursor - 1);
  const NODE_W = 88, NODE_H = 28;
  const GAP_DEPTH = 78;
  const GAP_COL = 100;
  const PAD = 24;

  const W = orientation === 'vertical'
    ? Math.max(360, maxCol * GAP_COL + NODE_W + PAD * 2)
    : Math.max(360, maxDepth * GAP_DEPTH + NODE_W + PAD * 2);
  const H = orientation === 'vertical'
    ? Math.max(220, maxDepth * GAP_DEPTH + NODE_H + PAD * 2)
    : Math.max(220, maxCol * GAP_COL + NODE_H + PAD * 2);

  const center = (p: Pos): { cx: number; cy: number } => {
    if (orientation === 'vertical') {
      return { cx: PAD + NODE_W / 2 + p.col * GAP_COL, cy: PAD + NODE_H / 2 + p.depth * GAP_DEPTH };
    }
    return { cx: PAD + NODE_W / 2 + p.depth * GAP_DEPTH, cy: PAD + NODE_H / 2 + p.col * GAP_COL };
  };

  const byId: Record<string, Pos> = {};
  positioned.forEach(p => { byId[p.id] = p; });

  const connectorPath = (parent: Pos, child: Pos): string => {
    const a = center(parent), b = center(child);
    if (orientation === 'vertical') {
      const ay = a.cy + NODE_H / 2;
      const by = b.cy - NODE_H / 2;
      const my = (ay + by) / 2;
      return `M ${a.cx} ${ay} L ${a.cx} ${my} L ${b.cx} ${my} L ${b.cx} ${by}`;
    } else {
      const ax = a.cx + NODE_W / 2;
      const bx = b.cx - NODE_W / 2;
      const mx = (ax + bx) / 2;
      return `M ${ax} ${a.cy} L ${mx} ${a.cy} L ${mx} ${b.cy} L ${bx} ${b.cy}`;
    }
  };

  return (
    <div className="w-full h-full p-2 flex flex-col">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <div className="text-xs text-[#4a9eff]">{name}</div>
        <div className="text-[9px] text-[#4a6a96]">
          {orientation === 'vertical' ? '纵向' : '横向'} · 点击节点展开/收起
        </div>
      </div>
      <div className="flex-1 overflow-auto rounded bg-[#03142d]/40 border border-[#1a3a6e]">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
          {positioned.filter(p => p.parent && byId[p.parent]).map(p => (
            <path key={`l-${p.id}`} d={connectorPath(byId[p.parent!], p)}
              fill="none" stroke="#1677ff" strokeOpacity="0.55" strokeWidth="1.2" />
          ))}
          {positioned.map(p => {
            const { cx, cy } = center(p);
            const isRoot = p.depth === 0;
            const fill = isRoot ? '#1677ff' : p.hasChildren ? '#0a1f3e' : '#071629';
            const stroke = isRoot ? '#4a9eff' : p.hasChildren ? '#1677ff' : '#1a3a6e';
            const textColor = isRoot ? '#ffffff' : '#c8dcf8';
            return (
              <g key={p.id} style={{ cursor: p.hasChildren ? 'pointer' : 'default' }}
                onClick={(e) => { e.stopPropagation(); if (p.hasChildren) toggle(p.id); }}>
                <rect x={cx - NODE_W / 2} y={cy - NODE_H / 2} width={NODE_W} height={NODE_H}
                  rx={6} ry={6} fill={fill} stroke={stroke} strokeWidth="1" />
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle"
                  fontSize="11" fill={textColor}>
                  {p.label.length > 8 ? p.label.slice(0, 7) + '…' : p.label}
                </text>
                {p.hasChildren && (
                  <g>
                    <circle cx={cx + NODE_W / 2 - 8} cy={cy - NODE_H / 2 + 8} r="6"
                      fill="#03142d" stroke="#4a9eff" strokeWidth="0.8" />
                    <text x={cx + NODE_W / 2 - 8} y={cy - NODE_H / 2 + 8}
                      textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#4a9eff">
                      {p.isOpen ? '−' : '+'}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ── Sidebar Material Thumbnail ────────────────────────────────

export function SidebarMaterialThumb({ cat, idx }: { cat: string; idx: number }) {
  const i = idx % 8;
  if (cat === 'button') {
    const BTNS = [
      <div key={0} className="px-2 py-0.5 rounded text-[8px] text-white bg-gradient-to-r from-[#1677ff] to-[#0ea5e9] shadow shadow-[#1677ff]/40">主要按钮</div>,
      <div key={1} className="px-2 py-0.5 rounded text-[8px] text-[#1677ff] border border-[#1677ff]">线框按钮</div>,
      <div key={2} className="px-2 py-0.5 rounded-full text-[8px] text-white bg-[#ff4d4f]">危险按钮</div>,
      <div key={3} className="px-2 py-0.5 rounded text-[8px] text-white bg-[#22c55e]">成功按钮</div>,
      <div key={4} className="px-2 py-0.5 rounded-full text-[8px] text-white bg-gradient-to-r from-[#a855f7] to-[#ec4899]">胶囊按钮</div>,
      <div key={5} className="px-2 py-0.5 rounded text-[8px] text-[#faad14] border border-[#faad14]/50 bg-[#faad14]/10">警告按钮</div>,
    ];
    return BTNS[i % BTNS.length];
  }
  if (cat === 'title') {
    const TITLES = [
      <div key={0} className="flex flex-col items-center gap-0.5">
        <div className="text-[9px] text-[#4a9eff]" style={{ fontWeight: 700 }}>大屏标题</div>
        <div className="w-8 h-px bg-[#1677ff]" />
      </div>,
      <div key={1} className="flex items-center gap-1">
        <div className="w-0.5 h-3 bg-[#1677ff] rounded" />
        <div className="text-[9px] text-[#e8f4ff]" style={{ fontWeight: 700 }}>竖线标题</div>
      </div>,
      <div key={2} className="flex items-center gap-0.5">
        <div className="w-1.5 h-1.5 rotate-45 bg-[#06b6d4]" />
        <div className="text-[9px] text-[#06b6d4]" style={{ fontWeight: 700 }}>菱形标题</div>
        <div className="w-1.5 h-1.5 rotate-45 bg-[#06b6d4]" />
      </div>,
      <div key={3} className="flex flex-col items-center gap-0.5">
        <div className="flex items-center gap-1">
          <div className="h-px bg-[#a855f7]/50 w-4" />
          <div className="text-[9px] text-[#a855f7]" style={{ fontWeight: 700 }}>对称标题</div>
          <div className="h-px bg-[#a855f7]/50 w-4" />
        </div>
      </div>,
      <div key={4} className="text-[9px]" style={{ fontWeight: 700, background: 'linear-gradient(90deg,#1677ff,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>渐变标题</div>,
      <div key={5} className="px-1.5 py-0.5 border border-[#22c55e]/50 rounded" style={{ boxShadow: '0 0 6px #22c55e44' }}>
        <div className="text-[9px] text-[#22c55e]" style={{ fontWeight: 700 }}>荧光标题</div>
      </div>,
    ];
    return TITLES[i % TITLES.length];
  }
  if (cat === 'subtitle') {
    const SUBS = [
      <div key={0} className="text-[8px] text-[#c8dcf8]">— 副标题 —</div>,
      <div key={1} className="flex items-center gap-1 text-[8px] text-[#8ba8c8]"><span className="text-[#4a9eff] text-[6px]">▶</span>数据概览</div>,
      <div key={2} className="flex items-center gap-1 text-[8px]"><span className="w-1.5 h-1.5 rounded-full bg-[#1677ff] inline-block shrink-0" /><span className="text-[#c8dcf8]">模块标题</span></div>,
      <div key={3} className="text-[8px] text-[#8ba8c8] border-b border-[#1677ff]/30 pb-0.5">系统状态</div>,
      <div key={4} className="flex items-center gap-0.5 text-[8px] text-[#06b6d4]"><span className="w-0.5 h-3 bg-[#06b6d4] rounded" /><span>实时数据</span></div>,
      <div key={5} className="text-[8px] text-[#4a6a96] tracking-widest">SECTION</div>,
    ];
    return SUBS[i % SUBS.length];
  }
  if (cat === 'border') {
    if (i === 1) return <div className="w-[70%] h-[55%] rounded" style={{ border: '1px dashed #4a9eff88' }} />;
    if (i === 2) return (
      <div className="w-[70%] h-[55%] border border-[#06b6d4]/70 rounded relative">
        <div className="absolute inset-1 rounded border border-[#06b6d4]/30" />
      </div>
    );
    if (i === 3) return (
      <div className="w-[70%] h-[55%] relative" style={{ border: '1px solid #4a9eff44' }}>
        {[{ top: -1, left: -1 }, { top: -1, right: -1 }, { bottom: -1, left: -1 }, { bottom: -1, right: -1 }].map((s, k) => (
          <div key={k} className="absolute w-2 h-2" style={{ ...s, borderTopWidth: k < 2 ? 2 : 0, borderBottomWidth: k >= 2 ? 2 : 0, borderLeftWidth: k % 2 === 0 ? 2 : 0, borderRightWidth: k % 2 !== 0 ? 2 : 0, borderStyle: 'solid', borderColor: '#4a9eff' }} />
        ))}
      </div>
    );
    if (i === 4) return <div className="w-[70%] h-[55%] rounded border border-[#1677ff]" style={{ boxShadow: '0 0 8px #1677ff44, inset 0 0 8px #1677ff11' }} />;
    if (i === 5) return (
      <svg className="w-[70%] h-[55%]" viewBox="0 0 60 40" fill="none">
        <polygon points="8,0 60,0 60,40 0,40 0,8" stroke="#4a9eff" strokeWidth="1.5" strokeOpacity="0.7" fill="none"/>
        <polygon points="8,0 11,0 11,3 8,3" fill="#4a9eff" fillOpacity="0.8"/>
      </svg>
    );
    if (i === 6) return (
      <div className="w-[70%] h-[55%] relative" style={{ border: '1px solid #a855f744' }}>
        {[[0,0],[1,0],[0,1],[1,1]].map(([r,c], k) => (
          <div key={k} className="absolute" style={{ top: r ? 'auto' : -3, bottom: r ? -3 : 'auto', left: c ? 'auto' : -3, right: c ? -3 : 'auto' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-[#a855f7]" />
          </div>
        ))}
      </div>
    );
    if (i === 7) return (
      <svg className="w-[70%] h-[55%]" viewBox="0 0 60 40" fill="none">
        <rect x="1" y="1" width="58" height="38" rx="2" stroke="#22c55e" strokeWidth="1" strokeOpacity="0.6"/>
        <line x1="0" y1="8" x2="6" y2="8" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.8"/>
        <circle cx="6" cy="8" r="1.5" fill="#22c55e" fillOpacity="0.8"/>
        <line x1="60" y1="32" x2="54" y2="32" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.8"/>
        <circle cx="54" cy="32" r="1.5" fill="#22c55e" fillOpacity="0.8"/>
      </svg>
    );
    return (
      <div className="w-[70%] h-[55%] border border-[#4a9eff]/60 rounded relative">
        {[{ top: -3, left: -3 }, { top: -3, right: -3 }, { bottom: -3, left: -3 }, { bottom: -3, right: -3 }].map((s, k) => (
          <div key={k} className="absolute w-1.5 h-1.5 bg-[#4a9eff] rounded-sm" style={s} />
        ))}
      </div>
    );
  }
  if (cat === 'decor') {
    if (i === 1) return <div className="w-5 h-5 rotate-45 border border-[#06b6d4] bg-[#06b6d4]/10" />;
    if (i === 2) return (
      <svg className="w-12 h-8" viewBox="0 0 48 32" fill="none">
        {[4,8,12,16,20,24,28].map((y, k) => (
          <line key={k} x1="0" y1={y} x2="48" y2={y} stroke="#4a9eff" strokeWidth="0.5" strokeOpacity={0.3 + k * 0.07} strokeDasharray="3 3"/>
        ))}
        <line x1="0" y1="14" x2="48" y2="14" stroke="#4a9eff" strokeWidth="1" strokeOpacity="0.8"/>
      </svg>
    );
    if (i === 3) return (
      <svg className="w-8 h-10" viewBox="0 0 32 40" fill="none">
        <polygon points="16,1 31,9 31,31 16,39 1,31 1,9" stroke="#a855f7" strokeWidth="1.5" strokeOpacity="0.8" fill="none"/>
        <polygon points="16,7 25,12 25,28 16,33 7,28 7,12" stroke="#a855f7" strokeWidth="0.5" strokeOpacity="0.4" fill="#a855f7" fillOpacity="0.05"/>
      </svg>
    );
    if (i === 4) return (
      <svg className="w-12 h-8" viewBox="0 0 48 32" fill="none">
        {Array.from({length:4},(_,r)=>Array.from({length:6},(_,c)=>(
          <circle key={`${r}-${c}`} cx={c*8+4} cy={r*8+4} r="1.5" fill="#f97316" fillOpacity={0.4+r*0.1}/>
        )))}
      </svg>
    );
    if (i === 5) return (
      <svg className="w-12 h-6" viewBox="0 0 48 24" fill="none">
        <polyline points="0,12 8,6 16,12 24,6 32,12 48,6" stroke="#eab308" strokeWidth="1.5" strokeOpacity="0.8" fill="none"/>
        <polyline points="0,18 8,12 16,18 24,12 32,18 48,12" stroke="#eab308" strokeWidth="0.5" strokeOpacity="0.4" fill="none"/>
      </svg>
    );
    if (i === 6) return (
      <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none">
        {Array.from({length:6},(_,k)=>{
          const a = k * 60 * Math.PI/180;
          return <line key={k} x1="16" y1="16" x2={16+13*Math.cos(a)} y2={16+13*Math.sin(a)} stroke="#ec4899" strokeWidth="1" strokeOpacity={0.5+k*0.08}/>;
        })}
        <circle cx="16" cy="16" r="2.5" fill="#ec4899" fillOpacity="0.8"/>
      </svg>
    );
    if (i === 7) return (
      <svg className="w-12 h-8" viewBox="0 0 48 32" fill="none">
        <path d="M6,2 L2,2 L2,30 L6,30" stroke="#ef4444" strokeWidth="1.5" strokeOpacity="0.7" fill="none"/>
        <path d="M42,2 L46,2 L46,30 L42,30" stroke="#ef4444" strokeWidth="1.5" strokeOpacity="0.7" fill="none"/>
        <line x1="14" y1="16" x2="34" y2="16" stroke="#ef4444" strokeWidth="0.5" strokeOpacity="0.4" strokeDasharray="3 3"/>
      </svg>
    );
    return (
      <div className="relative w-8 h-8 flex items-center justify-center">
        <div className="absolute w-8 h-8 rounded-full border border-[#1677ff]/40" />
        <div className="absolute w-5 h-5 rounded-full border border-[#1677ff]/70" />
        <div className="absolute w-2 h-2 rounded-full bg-[#1677ff]/60" />
      </div>
    );
  }
  if (cat === 'bg') {
    const BGS = [
      'linear-gradient(135deg,#03142d,#1a3a6e)',
      'linear-gradient(135deg,#021a1f,#0e3a5f)',
      'linear-gradient(135deg,#160d2e,#3b1c5a)',
      'linear-gradient(135deg,#021a1f,#0f3b3a)',
    ];
    return <div className="w-[70%] h-[55%] rounded" style={{ background: BGS[i % BGS.length] }} />;
  }
  if (cat === 'icon') return <Smile className="w-4 h-4 text-[#4a9eff]" />;
  return <Star className="w-4 h-4 text-[#4a9eff]" />;
}

// ── Preview Thumbnails ────────────────────────────────────────

export function ModalPreviewThumb() {
  return (
    <div className="w-full h-full flex items-center justify-center p-1">
      <div className="w-[80%] h-[75%] rounded border border-[#a855f7]/70 bg-[#160d2e]/80 flex flex-col overflow-hidden shadow-lg">
        <div className="h-[28%] px-1.5 flex items-center justify-between bg-[#a855f7]/20 border-b border-[#a855f7]/30">
          <div className="w-4 h-1 rounded-full bg-[#a855f7]/70" />
          <div className="flex items-center gap-0.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#a855f7]/60" />
          </div>
        </div>
        <div className="flex-1 px-1.5 py-1 space-y-0.5">
          <div className="w-full h-0.5 rounded-full bg-[#a855f7]/20" />
          <div className="w-3/4 h-0.5 rounded-full bg-[#a855f7]/15" />
          <div className="w-1/2 h-0.5 rounded-full bg-[#a855f7]/10" />
        </div>
        <div className="h-[22%] px-1.5 flex items-center justify-end gap-0.5 border-t border-[#a855f7]/20">
          <div className="px-1 py-0.5 rounded text-[6px] text-[#a855f7] border border-[#a855f7]/40">取消</div>
          <div className="px-1 py-0.5 rounded text-[6px] text-white bg-[#a855f7]/60">确定</div>
        </div>
      </div>
    </div>
  );
}

export function TabPreviewThumb() {
  return (
    <div className="w-full h-full flex items-center justify-center p-1">
      <div className="w-[88%] h-[78%] rounded border border-[#06b6d4]/60 bg-[#021a1f]/80 flex flex-col overflow-hidden">
        <div className="flex border-b border-[#06b6d4]/30">
          {['Tab1', 'Tab2', 'Tab3'].map((t, i) => (
            <div key={t} className={`flex-1 text-center py-0.5 text-[6px] ${i === 0 ? 'text-[#06b6d4] bg-[#06b6d4]/15 border-b-2 border-[#06b6d4]' : 'text-[#4a6a96]'}`}>{t}</div>
          ))}
        </div>
        <div className="flex-1 px-1.5 py-1 space-y-0.5">
          <div className="w-full h-0.5 rounded-full bg-[#06b6d4]/25" />
          <div className="w-4/5 h-0.5 rounded-full bg-[#06b6d4]/15" />
          <div className="w-2/3 h-0.5 rounded-full bg-[#06b6d4]/10" />
        </div>
      </div>
    </div>
  );
}

// ── Canvas Modal & Tabs ───────────────────────────────────────

export function CanvasModalElement({ name }: { name: string }) {
  return (
    <div className="w-full h-full relative flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30 rounded" />
      <div className="relative w-[85%] h-[88%] rounded-lg bg-[#0d1f3c] border border-[#a855f7]/60 flex flex-col overflow-hidden shadow-2xl"
        style={{ boxShadow: '0 0 24px rgba(168,85,247,0.15), 0 8px 32px rgba(0,0,0,0.5)' }}>
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#a855f7]/30 bg-[#a855f7]/10 shrink-0">
          <span className="text-xs text-[#e8f4ff]" style={{ fontWeight: 600 }}>{name}</span>
          <button className="w-5 h-5 rounded-full bg-[#a855f7]/20 border border-[#a855f7]/40 flex items-center justify-center hover:bg-[#a855f7]/30 transition-all">
            <X className="w-3 h-3 text-[#a855f7]" />
          </button>
        </div>
        <div className="flex-1 px-4 py-3 space-y-2 overflow-hidden">
          <div className="h-2 rounded-full bg-[#1a3a6e]/60 w-full" />
          <div className="h-2 rounded-full bg-[#1a3a6e]/40 w-4/5" />
          <div className="h-2 rounded-full bg-[#1a3a6e]/30 w-2/3" />
          <div className="mt-3 h-16 rounded border border-[#1a3a6e] bg-[#071629]/60 flex items-center justify-center">
            <span className="text-[10px] text-[#4a6a96]">内容区域</span>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-4 py-2.5 border-t border-[#a855f7]/20 shrink-0">
          <button className="px-3 h-7 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#a855f7]/60 hover:text-[#c8dcf8] transition-all">取消</button>
          <button className="px-3 h-7 rounded text-xs text-white bg-[#a855f7] hover:bg-[#9333ea] transition-all">确定</button>
        </div>
      </div>
    </div>
  );
}

export function CanvasTabsElement({ name }: { name: string }) {
  const [activeTab, setActiveTab] = useState(0);
  const tabs = ['选项卡一', '选项卡二', '选项卡三'];
  return (
    <div className="w-full h-full flex flex-col bg-[#071629] rounded overflow-hidden">
      <div className="flex border-b border-[#1a3a6e] shrink-0 bg-[#0a1f3e]">
        {tabs.map((t, i) => (
          <button key={t} onClick={(e) => { e.stopPropagation(); setActiveTab(i); }}
            className={`relative px-4 h-9 text-xs transition-all shrink-0
              ${activeTab === i ? 'text-[#06b6d4] bg-[#071629]' : 'text-[#8ba8c8] hover:text-[#c8dcf8] hover:bg-[#071629]/50'}`}>
            {t}
            {activeTab === i && <div className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#06b6d4] rounded-full" />}
          </button>
        ))}
      </div>
      <div className="flex-1 p-3 flex flex-col gap-2">
        <div className="text-[10px] text-[#4a6a96]">{name} · {tabs[activeTab]}</div>
        <div className="flex-1 rounded border border-[#1a3a6e] bg-[#03142d]/50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-1.5">
            <Layers2 className="w-6 h-6 text-[#06b6d4]/50" />
            <span className="text-[10px] text-[#4a6a96]">Tab {activeTab + 1} 内容区</span>
          </div>
        </div>
        <div className="flex gap-2">
          {[40, 60, 30].map((w, k) => (
            <div key={k} className="h-1.5 rounded-full bg-[#06b6d4]/30" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function CustomElementRender({ el }: { el: CanvasElement }) {
  const meta = el.customMeta as CustomComponentMeta | undefined;
  const props = el.customProps || {};
  const color = props.primaryColor || '#a855f7';
  return (
    <div className="w-full h-full relative overflow-hidden flex flex-col" style={{ background: 'linear-gradient(135deg,#1f1048,#03142d)', border: `1px solid ${color}55` }}>
      <div className="px-3 py-1.5 flex items-center gap-2 border-b" style={{ borderColor: `${color}44` }}>
        <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: color }} />
        <span className="text-xs truncate" style={{ color, fontWeight: 600 }}>{props.title || el.name}</span>
        <span className="ml-auto text-[10px]" style={{ color: `${color}99` }}>v{meta?.version || '1.0.0'}</span>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="text-3xl" style={{ color, fontWeight: 700 }}>{props.value ?? 0}<span className="text-xs ml-1" style={{ color: `${color}aa` }}>{props.unit || ''}</span></div>
          <div className="text-[10px] mt-1" style={{ color: `${color}88` }}>自定义组件渲染</div>
        </div>
      </div>
    </div>
  );
}

export function SourceStatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-[#1a3a6e]/60 text-[11px]">
      <span className="text-[#4a6a96]">{label}</span>
      <span className="text-[#c8dcf8] truncate ml-2 max-w-[60%]" title={value}>{value}</span>
    </div>
  );
}

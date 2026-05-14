import {
  LayoutGrid, Rows3, Columns3, AlignVerticalJustifyCenter, Layers as LayersIcon,
  SplitSquareHorizontal, PanelTop, Move, Boxes,
} from 'lucide-react';

export type LayoutKind =
  | 'grid' | 'flex-row' | 'flex-col' | 'stack' | 'absolute' | 'split-h' | 'split-v' | 'tabs' | 'magnetic';

export interface LayoutMeta {
  kind: LayoutKind | 'custom';
  name: string;
  desc: string;
  icon: any;
  color: string;
  defaultSize: { w: number; h: number };
  customId?: string;
  hooks?: string[];
}

const BUILTIN_LAYOUTS: LayoutMeta[] = [
  { kind: 'grid',     name: '栅格布局',   desc: '24 列响应式栅格', icon: LayoutGrid, color: '#4a9eff', defaultSize: { w: 1200, h: 600 } },
  { kind: 'flex-row', name: '横向 Flex', desc: '主轴横向，自动换行', icon: Columns3, color: '#06b6d4', defaultSize: { w: 1000, h: 200 } },
  { kind: 'flex-col', name: '纵向 Flex', desc: '主轴纵向，间距均分', icon: Rows3, color: '#22c55e', defaultSize: { w: 320, h: 600 } },
  { kind: 'stack',    name: '堆叠布局',   desc: 'Z 轴堆叠，绝对居中', icon: AlignVerticalJustifyCenter, color: '#a855f7', defaultSize: { w: 420, h: 320 } },
  { kind: 'absolute', name: '绝对布局',   desc: '坐标自由定位（默认）', icon: Move, color: '#eab308', defaultSize: { w: 600, h: 400 } },
  { kind: 'split-h',  name: '左右分割',   desc: '可拖拽分隔条', icon: SplitSquareHorizontal, color: '#ec4899', defaultSize: { w: 1000, h: 400 } },
  { kind: 'split-v',  name: '上下分割',   desc: '可拖拽分隔条', icon: PanelTop, color: '#f97316', defaultSize: { w: 800, h: 600 } },
  { kind: 'tabs',     name: '标签布局',   desc: 'Tab 切换面板', icon: LayersIcon, color: '#0ea5e9', defaultSize: { w: 800, h: 480 } },
  { kind: 'magnetic', name: '磁吸布局',   desc: '吸附对齐与等距分布', icon: Boxes, color: '#14b8a6', defaultSize: { w: 900, h: 500 } },
];

interface Props {
  onDragStart: (e: React.DragEvent, meta: LayoutMeta) => void;
  onToast: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function LayoutPanel({ onDragStart }: Props) {
  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5">
      <div className="grid grid-cols-2 gap-1.5">
        {BUILTIN_LAYOUTS.map(m => {
          const I = m.icon;
          return (
            <div key={m.kind} className="flex flex-col gap-0.5">
              <div className="text-[9px] text-[#8ba8c8] truncate text-center" title={m.desc}>{m.name}</div>
              <div
                draggable
                onDragStart={(e) => onDragStart(e, m)}
                className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center cursor-grab hover:border-[#1677ff] transition-all relative overflow-hidden"
              >
                <LayoutThumb kind={m.kind as LayoutKind} color={m.color} />
                <I className="absolute top-0.5 right-0.5 w-3 h-3" style={{ color: m.color }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LayoutThumb({ kind, color }: { kind: LayoutKind; color: string }) {
  const c = color || '#4a9eff';
  if (kind === 'grid') return (
    <div className="w-[78%] h-[72%] grid grid-cols-3 grid-rows-2 gap-0.5">
      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="rounded-sm" style={{ background: `${c}55`, border: `1px solid ${c}88` }} />)}
    </div>
  );
  if (kind === 'flex-row') return (
    <div className="w-[78%] h-[60%] flex gap-1">
      {Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-1 rounded-sm" style={{ background: `${c}55`, border: `1px solid ${c}88` }} />)}
    </div>
  );
  if (kind === 'flex-col') return (
    <div className="w-[60%] h-[78%] flex flex-col gap-1">
      {Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-1 rounded-sm" style={{ background: `${c}55`, border: `1px solid ${c}88` }} />)}
    </div>
  );
  if (kind === 'stack') return (
    <div className="relative w-[68%] h-[68%]">
      {[0,1,2].map(i => (
        <div key={i} className="absolute rounded-sm" style={{
          inset: i*6, background: `${c}${['33','55','88'][i]}`, border: `1px solid ${c}aa`
        }} />
      ))}
    </div>
  );
  if (kind === 'absolute') return (
    <div className="relative w-[78%] h-[72%]" style={{ border: `1px dashed ${c}77` }}>
      <div className="absolute rounded-sm" style={{ left: 4, top: 4, width: 18, height: 12, background: `${c}66`, border: `1px solid ${c}` }} />
      <div className="absolute rounded-sm" style={{ right: 4, bottom: 4, width: 22, height: 14, background: `${c}66`, border: `1px solid ${c}` }} />
    </div>
  );
  if (kind === 'split-h') return (
    <div className="w-[78%] h-[60%] flex">
      <div className="flex-1 rounded-l-sm" style={{ background: `${c}55`, border: `1px solid ${c}88` }} />
      <div className="w-1 bg-[#4a9eff]" />
      <div className="flex-[2] rounded-r-sm" style={{ background: `${c}33`, border: `1px solid ${c}88` }} />
    </div>
  );
  if (kind === 'split-v') return (
    <div className="w-[60%] h-[78%] flex flex-col">
      <div className="flex-1 rounded-t-sm" style={{ background: `${c}55`, border: `1px solid ${c}88` }} />
      <div className="h-1 bg-[#4a9eff]" />
      <div className="flex-[2] rounded-b-sm" style={{ background: `${c}33`, border: `1px solid ${c}88` }} />
    </div>
  );
  if (kind === 'tabs') return (
    <div className="w-[78%] h-[72%] flex flex-col">
      <div className="flex gap-0.5 h-3">
        <div className="flex-1 rounded-t-sm" style={{ background: c }} />
        <div className="flex-1 rounded-t-sm" style={{ background: `${c}44` }} />
        <div className="flex-1 rounded-t-sm" style={{ background: `${c}44` }} />
      </div>
      <div className="flex-1 rounded-b-sm" style={{ background: `${c}33`, border: `1px solid ${c}88` }} />
    </div>
  );
  return (
    <div className="relative w-[78%] h-[72%]" style={{ border: `1px dashed ${c}55` }}>
      <div className="absolute" style={{ left: 0, right: 0, top: '33%', height: 1, background: `${c}55` }} />
      <div className="absolute" style={{ left: 0, right: 0, top: '66%', height: 1, background: `${c}55` }} />
      <div className="absolute rounded-sm" style={{ left: 4, top: 2, width: 16, height: 14, background: `${c}66`, border: `1px solid ${c}` }} />
      <div className="absolute rounded-sm" style={{ right: 4, top: '36%', width: 16, height: 12, background: `${c}66`, border: `1px solid ${c}` }} />
    </div>
  );
}

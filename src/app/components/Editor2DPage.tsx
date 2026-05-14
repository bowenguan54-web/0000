import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Home, Undo2, Redo2, Save, Eye, Search, Lock, Unlock,
  EyeOff, Layers as LayersIcon, Plus, Minus, Globe,
  Copy, Check, X, Trash2,
  AlignLeft, MousePointer2,
  ChevronRight, ChevronDown, Monitor, Play,
  Shapes, Settings, Wand2,
  Zap, Database, Code2, FileJson, Download, ClipboardCheck,
  Upload, Maximize, Layers2,
  Wind, GitBranch, Car, Triangle, MoreHorizontal,
  Type, Square, Clock, ToggleLeft, AlertTriangle, Table2,
  History, DatabaseZap, TrendingUp, ClipboardList, LayoutGrid,
  BarChart3, Image as ImageIcon,
  ArrowUpToLine, ArrowDownToLine, RotateCw,
  FileCode2, FolderPlus, Folder,
} from 'lucide-react';
import { ScriptEditorModal } from './ScriptEditorModal';
import { DynamicDataPanel } from './DynamicDataPanel';
import { SvgCanvas } from './editor2d/SvgCanvas';
import type { NodeBindings, NodeEvents, NodeAnimation, Editor2DNode } from './editor2d/types';
import type { DrawTool } from './editor2d/DrawingLayer';
import { importSvgString, importDxfStub } from './editor2d/svgImport';
import type { DataContext } from './editor2d/runtime';
import { AlignmentToolbar, applyAlignment, type AlignKind } from './editor2d/AlignmentToolbar';
import { VectorDrawModal } from './editor2d/VectorDrawModal';
import { CodeDrivenShapeModal } from './editor2d/CodeDrivenShapeModal';
import { EventTab2D } from './editor2d/EventTab2D';
import { DomPluginModal } from './editor2d/DomPluginModal';
import { InteractionRelationPanel } from './editor2d/InteractionRelationPanel';
import { InteractionRelationGraph } from './editor2d/InteractionRelationGraph';
import { StyleInspector, type AlignMode } from './shared/StyleInspector';

interface Editor2DPageProps {
  projectName: string;
  onBackHome: () => void;
}

type LeftTab  = 'layers' | 'symbols' | 'widgets';
type SymbolCat = 'pump' | 'pipe' | 'valve' | 'vehicle' | 'geometry' | 'other';

interface CanvasElement {
  id: string; name: string; type: string;
  x: number; y: number; w: number; h: number;
  locked: boolean; visible: boolean;
  bg?: string; rotation?: number; groupId?: string;
  symbolCat?: SymbolCat; symbolIdx?: number; symbolColor?: string;
  preview?: string;
  // Reserved extension points consumed by the SVG engine roadmap.
  bindings?: NodeBindings;
  events?: NodeEvents;
  script?: string;
  condition?: string;
  animation?: NodeAnimation;
  [key: string]: any;
}
interface ToastMsg { id: number; text: string; type: 'success' | 'error' | 'info' }

// ── Symbol data ───────────────────────────────────────────────
const SYMBOL_CATS: { key: SymbolCat; label: string; icon: React.ElementType }[] = [
  { key: 'pump',     label: '泵',   icon: Wind },
  { key: 'pipe',     label: '管道', icon: GitBranch },
  { key: 'valve',    label: '阀门', icon: Settings },
  { key: 'vehicle',  label: '车',   icon: Car },
  { key: 'geometry', label: '图形', icon: Triangle },
  { key: 'other',    label: '其他', icon: MoreHorizontal },
];
const SYMBOL_ITEMS: Record<SymbolCat, { id: number; name: string; color: string }[]> = {
  pump: [
    { id:0,name:'离心泵',color:'#1677ff'},{id:1,name:'柱塞泵',color:'#1677ff'},
    { id:2,name:'螺杆泵',color:'#1677ff'},{id:3,name:'齿轮泵',color:'#06b6d4'},
    { id:4,name:'隔膜泵',color:'#06b6d4'},{id:5,name:'真空泵',color:'#06b6d4'},
    { id:6,name:'压缩机',color:'#22c55e'},{id:7,name:'鼓风机',color:'#22c55e'},
  ],
  pipe: [
    { id:0,name:'直管',   color:'#4a9eff'},{id:1,name:'L型弯管',color:'#4a9eff'},
    { id:2,name:'T型三通',color:'#4a9eff'},{id:3,name:'十字四通',color:'#06b6d4'},
    { id:4,name:'渐缩管', color:'#06b6d4'},{id:5,name:'伸缩节', color:'#06b6d4'},
    { id:6,name:'高压管', color:'#f97316'},{id:7,name:'绝热管', color:'#f97316'},
  ],
  valve: [
    { id:0,name:'截止阀',color:'#22c55e'},{id:1,name:'球阀',  color:'#22c55e'},
    { id:2,name:'蝶阀',  color:'#22c55e'},{id:3,name:'闸阀',  color:'#eab308'},
    { id:4,name:'止回阀',color:'#eab308'},{id:5,name:'减压阀',color:'#eab308'},
    { id:6,name:'安全阀',color:'#ef4444'},{id:7,name:'电磁阀',color:'#a855f7'},
  ],
  vehicle: [
    { id:0,name:'CNG加气车',color:'#1677ff'},{id:1,name:'LNG槽车',color:'#1677ff'},
    { id:2,name:'工程车',   color:'#f97316'},{id:3,name:'叉车',   color:'#f97316'},
    { id:4,name:'轿车',     color:'#4a9eff'},{id:5,name:'货车',   color:'#4a9eff'},
  ],
  geometry: [
    { id:0,name:'矩形',  color:'#4a9eff'},{id:1,name:'圆形',  color:'#4a9eff'},
    { id:2,name:'三角形',color:'#22c55e'},{id:3,name:'菱形',  color:'#22c55e'},
    { id:4,name:'六边形',color:'#a855f7'},{id:5,name:'五角星',color:'#eab308'},
    { id:6,name:'箭头',  color:'#f97316'},{id:7,name:'椭圆',  color:'#06b6d4'},
    { id:8,name:'直线',  color:'#4a9eff'},
  ],
  other: [
    { id:0,name:'储气罐',color:'#1677ff'},{id:1,name:'储液罐',color:'#1677ff'},
    { id:2,name:'换热器',color:'#06b6d4'},{id:3,name:'分离器',color:'#06b6d4'},
    { id:4,name:'压力表',color:'#22c55e'},{id:5,name:'流量计',color:'#22c55e'},
    { id:6,name:'液位计',color:'#eab308'},{id:7,name:'温度计',color:'#ef4444'},
  ],
};
const WIDGET_ITEMS: { name: string; icon: React.ElementType; color: string; type: string; dw: number; dh: number }[] = [
  { name:'文本框',         icon:Type,          color:'#4a9eff', type:'text',   dw:200, dh:50  },
  { name:'矩形',           icon:Square,        color:'#4a9eff', type:'shape',  dw:160, dh:100 },
  { name:'图片',           icon:ImageIcon,     color:'#22c55e', type:'image',  dw:240, dh:180 },
  { name:'文字',           icon:AlignLeft,     color:'#4a9eff', type:'text',   dw:200, dh:50  },
  { name:'数字',           icon:Type,          color:'#06b6d4', type:'number', dw:160, dh:50  },
  { name:'按钮(交互)',     icon:MousePointer2, color:'#1677ff', type:'button', dw:120, dh:40  },
  { name:'开关(交互)',     icon:ToggleLeft,    color:'#22c55e', type:'switch', dw:80,  dh:40  },
  { name:'下拉选择',       icon:ChevronDown,   color:'#a855f7', type:'select', dw:200, dh:40  },
  { name:'时间',           icon:Clock,         color:'#06b6d4', type:'text',   dw:160, dh:50  },
  { name:'开关',           icon:ToggleLeft,    color:'#22c55e', type:'shape',  dw:80,  dh:40  },
  { name:'输入框',         icon:MousePointer2, color:'#a855f7', type:'text',   dw:200, dh:40  },
  { name:'按钮',           icon:MousePointer2, color:'#1677ff', type:'shape',  dw:120, dh:40  },
  { name:'视频',           icon:Play,          color:'#f97316', type:'video',  dw:320, dh:200 },
  { name:'告警提示',       icon:AlertTriangle, color:'#ef4444', type:'border', dw:240, dh:80  },
  { name:'表格',           icon:Table2,        color:'#06b6d4', type:'border', dw:320, dh:200 },
  { name:'实时告警',       icon:Zap,           color:'#ef4444', type:'border', dw:320, dh:200 },
  { name:'历史告警',       icon:History,       color:'#f97316', type:'border', dw:320, dh:200 },
  { name:'实时数据表格',   icon:Database,      color:'#1677ff', type:'border', dw:320, dh:200 },
  { name:'历史数据表格',   icon:DatabaseZap,   color:'#a855f7', type:'border', dw:320, dh:200 },
  { name:'实时趋势折线图', icon:TrendingUp,    color:'#22c55e', type:'chart',  dw:400, dh:240 },
  { name:'历史趋势折线图', icon:BarChart3,     color:'#06b6d4', type:'chart',  dw:400, dh:240 },
  { name:'操作日志',       icon:ClipboardList, color:'#8ba8c8', type:'border', dw:320, dh:200 },
  { name:'DOM 插件',       icon:FileCode2,     color:'#06b6d4', type:'plugin', dw:320, dh:200 },
];

// ── SymbolThumb ───────────────────────────────────────────────
function SymbolThumb({ cat, idx, color }: { cat: SymbolCat; idx: number; color: string }) {
  const c = color;
  if (cat === 'pump') return (
    <svg viewBox="0 0 48 36" className="w-full h-full p-1">
      {idx < 2 ? (<>
        <circle cx="24" cy="18" r="10" fill="none" stroke={c} strokeWidth="1.5" opacity="0.8"/>
        <circle cx="24" cy="18" r="5" fill={`${c}44`} stroke={c} strokeWidth="1"/>
        <line x1="5" y1="18" x2="14" y2="18" stroke={c} strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="34" y1="18" x2="43" y2="18" stroke={c} strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M19 13L24 18L29 13" fill="none" stroke={c} strokeWidth="1" opacity="0.6"/>
      </>) : idx < 5 ? (<>
        <rect x="8" y="10" width="32" height="16" rx="2" fill="none" stroke={c} strokeWidth="1.5" opacity="0.8"/>
        <circle cx="18" cy="18" r="5" fill={`${c}33`} stroke={c} strokeWidth="1"/>
        <circle cx="30" cy="18" r="5" fill={`${c}33`} stroke={c} strokeWidth="1"/>
        <line x1="2" y1="18" x2="8" y2="18" stroke={c} strokeWidth="1.5"/>
        <line x1="40" y1="18" x2="46" y2="18" stroke={c} strokeWidth="1.5"/>
      </>) : (<>
        <path d="M8 26L24 8L40 26Z" fill={`${c}22`} stroke={c} strokeWidth="1.5"/>
        <line x1="24" y1="8" x2="24" y2="3" stroke={c} strokeWidth="1.5"/>
        <circle cx="24" cy="19" r="3" fill={c} opacity="0.6"/>
      </>)}
    </svg>
  );
  if (cat === 'pipe') return (
    <svg viewBox="0 0 48 36" className="w-full h-full p-1">
      {idx===0?(<><line x1="4" y1="14" x2="44" y2="14" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/><line x1="4" y1="22" x2="44" y2="22" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/></>)
      :idx===1?(<><path d="M4 14L28 14L28 30" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/><path d="M4 22L22 22L22 30" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/></>)
      :idx===2?(<><line x1="4" y1="18" x2="44" y2="18" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/><line x1="24" y1="4" x2="24" y2="18" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/></>)
      :idx===3?(<><line x1="4" y1="18" x2="44" y2="18" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/><line x1="24" y1="4" x2="24" y2="32" stroke={c} strokeWidth="3" strokeLinecap="round" opacity="0.8"/></>)
      :(<><path d="M4 18Q14 18 18 10Q22 2 28 18" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" opacity="0.8"/><line x1="28" y1="18" x2="44" y2="18" stroke={c} strokeWidth="2" strokeLinecap="round" opacity="0.8"/></>)}
    </svg>
  );
  if (cat === 'valve') return (
    <svg viewBox="0 0 48 36" className="w-full h-full p-1">
      {idx < 2 ? (<>
        <line x1="4" y1="18" x2="16" y2="18" stroke={c} strokeWidth="2" strokeLinecap="round"/>
        <line x1="32" y1="18" x2="44" y2="18" stroke={c} strokeWidth="2" strokeLinecap="round"/>
        <rect x="16" y="12" width="16" height="12" rx="1" fill={`${c}33`} stroke={c} strokeWidth="1.5"/>
        {idx===1&&<circle cx="24" cy="18" r="4" fill={`${c}55`} stroke={c} strokeWidth="1"/>}
        <line x1="24" y1="12" x2="24" y2="6" stroke={c} strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="20" y1="6" x2="28" y2="6" stroke={c} strokeWidth="2" strokeLinecap="round"/>
      </>) : idx < 5 ? (<>
        <line x1="4" y1="18" x2="44" y2="18" stroke={c} strokeWidth="2" strokeLinecap="round"/>
        <path d="M18 12L24 18L18 24Z" fill={`${c}55`} stroke={c} strokeWidth="1"/>
        <path d="M30 12L24 18L30 24Z" fill={`${c}55`} stroke={c} strokeWidth="1"/>
        <line x1="24" y1="12" x2="24" y2="6" stroke={c} strokeWidth="1.5" strokeLinecap="round"/>
      </>) : (<>
        <line x1="4" y1="18" x2="16" y2="18" stroke={c} strokeWidth="2" strokeLinecap="round"/>
        <line x1="32" y1="18" x2="44" y2="18" stroke={c} strokeWidth="2" strokeLinecap="round"/>
        <circle cx="24" cy="18" r="8" fill={`${c}22`} stroke={c} strokeWidth="1.5"/>
        <path d="M20 14L28 22M28 14L20 22" stroke={c} strokeWidth="1.5" strokeLinecap="round"/>
      </>)}
    </svg>
  );
  if (cat === 'vehicle') return (
    <svg viewBox="0 0 64 36" className="w-full h-full p-1">
      <rect x="4" y="14" width="56" height="16" rx="2" fill={`${c}22`} stroke={c} strokeWidth="1.5"/>
      <rect x="16" y="6" width="28" height="10" rx="2" fill={`${c}33`} stroke={c} strokeWidth="1"/>
      <circle cx="16" cy="30" r="5" fill={`${c}44`} stroke={c} strokeWidth="1.5"/>
      <circle cx="48" cy="30" r="5" fill={`${c}44`} stroke={c} strokeWidth="1.5"/>
      {idx>=2&&<rect x="44" y="10" width="14" height="12" rx="1" fill={`${c}22`} stroke={c} strokeWidth="1"/>}
    </svg>
  );
  if (cat === 'geometry') {
    const shapes: React.ReactNode[] = [
      <rect  key="r" x="8"  y="8"  width="32" height="20" rx="1"       fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      <circle key="c" cx="24" cy="18" r="13"                            fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      <polygon key="t" points="24,5 44,31 4,31"                         fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      <polygon key="d" points="24,4 42,18 24,32 6,18"                   fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      <polygon key="h" points="24,4 38,11 38,25 24,32 10,25 10,11"      fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      <polygon key="s" points="24,4 27,15 38,15 29,22 32,33 24,26 16,33 19,22 10,15 21,15" fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      <polygon key="a" points="4,14 30,14 30,8 44,18 30,28 30,22 4,22"  fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      <ellipse key="e" cx="24" cy="18" rx="18" ry="10"                  fill={`${c}33`} stroke={c} strokeWidth="1.5"/>,
      /* idx=8 直线 */
      <g key="l">
        <line x1="4" y1="18" x2="44" y2="18" stroke={c} strokeWidth="2.5" strokeLinecap="round"/>
        <circle cx="4"  cy="18" r="2" fill={c}/>
        <circle cx="44" cy="18" r="2" fill={c}/>
      </g>,
    ];
    return <svg viewBox="0 0 48 36" className="w-full h-full p-0.5">{shapes[idx]||shapes[0]}</svg>;
  }
  return (
    <svg viewBox="0 0 48 36" className="w-full h-full p-1">
      {idx<2?(<>
        <rect x="12" y="6" width="24" height="24" rx="12" fill={`${c}22`} stroke={c} strokeWidth="1.5"/>
        <line x1="12" y1="22" x2="36" y2="22" stroke={c} strokeWidth="1" opacity="0.5" strokeDasharray="2 2"/>
        <line x1="24" y1="30" x2="24" y2="34" stroke={c} strokeWidth="1.5"/>
      </>):idx<4?(<>
        <rect x="8" y="10" width="32" height="16" rx="8" fill={`${c}22`} stroke={c} strokeWidth="1.5"/>
        <line x1="16" y1="10" x2="16" y2="26" stroke={c} strokeWidth="1" opacity="0.5"/>
        <line x1="24" y1="10" x2="24" y2="26" stroke={c} strokeWidth="1" opacity="0.5"/>
        <line x1="32" y1="10" x2="32" y2="26" stroke={c} strokeWidth="1" opacity="0.5"/>
      </>):(<>
        <path d="M12 26A12 12 0 0 1 36 26" fill="none" stroke={c} strokeWidth="2" opacity="0.6"/>
        <circle cx="24" cy="26" r="2" fill={c}/>
        <line x1="24" y1="24" x2="18" y2="16" stroke={c} strokeWidth="1.5" strokeLinecap="round"/>
      </>)}
    </svg>
  );
}

// ── Widget canvas render ──────────────────────────────────────
function WidgetRender({ el, onTextEdit }: { el: CanvasElement; onTextEdit?: (id: string, text: string) => void }) {
  // Vector / engine node types — rendered inside the parent SvgNode's
  // <foreignObject>, so we wrap each in a 100%×100% inline <svg>.
  if (el.type === 'path') {
    return (
      <svg viewBox={`0 0 ${el.w} ${el.h}`} width="100%" height="100%" preserveAspectRatio="none">
        <path d={(el as any).pathD ?? ''} fill={(el as any).fill ?? 'none'}
          stroke={(el as any).stroke ?? '#4a9eff'} strokeWidth={(el as any).strokeWidth ?? 2}/>
      </svg>
    );
  }
  if (el.type === 'shapeRect') {
    return (
      <svg viewBox={`0 0 ${el.w} ${el.h}`} width="100%" height="100%" preserveAspectRatio="none">
        <rect x={1} y={1} width={el.w-2} height={el.h-2}
          fill={(el as any).fill ?? 'rgba(22,119,255,0.15)'}
          stroke={(el as any).stroke ?? '#4a9eff'} strokeWidth={(el as any).strokeWidth ?? 2}/>
      </svg>
    );
  }
  if (el.type === 'shapeEllipse') {
    return (
      <svg viewBox={`0 0 ${el.w} ${el.h}`} width="100%" height="100%" preserveAspectRatio="none">
        <ellipse cx={el.w/2} cy={el.h/2} rx={el.w/2-1} ry={el.h/2-1}
          fill={(el as any).fill ?? 'rgba(22,119,255,0.15)'}
          stroke={(el as any).stroke ?? '#4a9eff'} strokeWidth={(el as any).strokeWidth ?? 2}/>
      </svg>
    );
  }
  if (el.type === 'svgRaw') {
    return (
      <svg width="100%" height="100%" viewBox={(el as any).svgViewBox || `0 0 ${el.w} ${el.h}`}
        preserveAspectRatio="xMidYMid meet"
        dangerouslySetInnerHTML={{ __html: (el as any).svgRaw ?? '' }}/>
    );
  }
  if (el.type === 'connector') {
    const d = (el as any).pathD ?? '';
    return (
      <svg viewBox={`0 0 ${el.w} ${el.h}`} width="100%" height="100%" preserveAspectRatio="none" style={{overflow:'visible'}}>
        <path d={d} fill="none" stroke={(el as any).stroke ?? '#22d3ee'} strokeWidth={(el as any).strokeWidth ?? 2}/>
      </svg>
    );
  }
  if (el.type === 'group') {
    return <div className="w-full h-full border border-dashed border-[#22d3ee]/40 rounded"/>;
  }
  if (el.type === 'gis') {
    return <div className="w-full h-full flex items-center justify-center text-[#4a9eff] text-xs bg-[#0a2547]">GIS 图层</div>;
  }
  if (el.type === 'plugin') {
    return <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: (el as any).pluginHtml ?? '<div style="padding:8px;color:#8ba8c8">DOM 插件</div>' }}/>;
  }
  if (el.type === 'number') {
    const v = (el as any).text ?? '0.00';
    return <EditableText el={el} value={v} onChange={onTextEdit} className="w-full h-full flex items-center justify-center text-[#4a9eff] font-mono text-xl"/>;
  }
  if (el.type === 'button') {
    const v = (el as any).text ?? '按钮';
    return (
      <div className="w-full h-full flex items-center justify-center rounded bg-[#1677ff] text-white text-sm">
        <EditableText el={el} value={v} onChange={onTextEdit} className="px-2"/>
      </div>
    );
  }
  if (el.type === 'switch') {
    const on = (el as any).switchOn;
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className={`w-12 h-6 rounded-full relative transition-all ${on?'bg-[#22c55e]':'bg-[#1a3a6e]'}`}>
          <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${on?'left-6':'left-0.5'}`}/>
        </div>
      </div>
    );
  }
  if (el.type === 'select') {
    const v = (el as any).text ?? '请选择';
    return (
      <div className="w-full h-full flex items-center justify-between px-2 bg-[#03142d] border border-[#1a3a6e] rounded">
        <EditableText el={el} value={v} onChange={onTextEdit} className="text-xs text-[#c8dcf8] flex-1"/>
        <ChevronDown className="w-3.5 h-3.5 text-[#8ba8c8]"/>
      </div>
    );
  }
  if (el.type === 'chart') {
    const bars = [40,65,30,80,55,70];
    return (
      <div className="w-full h-full p-2 flex flex-col gap-1">
        <div className="text-[10px] text-[#4a9eff] truncate">{el.name}</div>
        <div className="flex-1 flex items-end gap-0.5 px-1">
          {bars.map((h,i) => <div key={i} className="flex-1 rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{height:`${h}%`}}/>)}
        </div>
      </div>
    );
  }
  // Straight line — render as SVG spanning full element width
  if (el.type === 'symbol' && el.symbolCat === 'geometry' && el.symbolIdx === 8) {
    const lc = el.symbolColor || '#4a9eff';
    const playing = (el as any).flowPlaying;
    const dir     = (el as any).flowDir as 'left'|'right'|'stop' || 'right';
    const speed   = (el as any).flowSpeed as number || 2;
    const style   = (el as any).flowStyle as string || 'solid';
    const fc      = (el as any).flowColor as string || '#22d3ee';
    const dashArr = style === 'dashed' ? '8 6' : style === 'dotted' ? '2 6' : undefined;
    return (
      <div className="relative w-full h-full flex items-center overflow-hidden">
        <svg width="100%" height="100%" style={{overflow:'visible'}}>
          <line x1="0" y1="50%" x2="100%" y2="50%"
            stroke={lc} strokeWidth={3} strokeLinecap="round"
            strokeDasharray={dashArr}/>
          {playing && (
            <line x1="0" y1="50%" x2="100%" y2="50%"
              stroke={fc} strokeWidth={3} strokeLinecap="round"
              strokeDasharray="14 24"
              style={{
                animation: `flowMove${dir==='left'?'Rev':''} ${(5/speed).toFixed(1)}s linear infinite`,
                strokeDashoffset: 0,
              }}/>
          )}
          <circle cx="0" cy="50%" r="3" fill={lc}/>
          <circle cx="100%" cy="50%" r="3" fill={lc}/>
        </svg>
      </div>
    );
  }
  // Pipe — render with optional flow animation overlay
  if (el.type === 'symbol' && el.symbolCat === 'pipe') {
    const playing = (el as any).flowPlaying;
    const dir     = (el as any).flowDir as 'left'|'right'|'stop' || 'right';
    const speed   = (el as any).flowSpeed as number || 2;
    const fc      = (el as any).flowColor as string || '#22d3ee';
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 p-1 relative overflow-hidden">
        <SymbolThumb cat="pipe" idx={el.symbolIdx||0} color={el.symbolColor||'#4a9eff'}/>
        <span className="text-[9px] text-[#8ba8c8] truncate max-w-full px-1">{el.name}</span>
        {playing && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded"
            style={{background:`linear-gradient(${dir==='left'?'270deg':'90deg'},transparent 0%,${fc}66 50%,transparent 100%)`,
              animation:`flowGlow ${(3/speed).toFixed(1)}s ease-in-out infinite`}}/>
        )}
      </div>
    );
  }
  if (el.type === 'symbol') return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-0.5 p-1">
      <SymbolThumb cat={el.symbolCat||'other'} idx={el.symbolIdx||0} color={el.symbolColor||'#4a9eff'}/>
      <span className="text-[9px] text-[#8ba8c8] truncate max-w-full px-1">{el.name}</span>
    </div>
  );
  if (el.type === 'video') return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-black/50">
      <Play className="w-6 h-6 text-white/50"/>
      <span className="text-[10px] text-white/40">{el.name}</span>
    </div>
  );
  if (el.type === 'text') {
    const v = (el as any).text ?? el.name;
    return <EditableText el={el} value={v} onChange={onTextEdit} className="w-full h-full flex items-center px-2 text-[11px] text-[#c8dcf8]"/>;
  }
  // Default: shape / unknown — still allow inline text editing on the label.
  {
    const v = (el as any).text ?? el.name;
    return (
      <div className="w-full h-full flex items-center px-2">
        <EditableText el={el} value={v} onChange={onTextEdit} className="text-[11px] text-[#c8dcf8] flex-1"/>
      </div>
    );
  }
}

// Inline-editable text used by text/number/button/select widgets.
// Double-click switches to a contentEditable span; blur or Enter commits.
function EditableText({ el, value, onChange, className }: {
  el: CanvasElement; value: string; onChange?: (id: string, t: string) => void; className?: string;
}) {
  const [editing, setEditing] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { if (editing && ref.current) { ref.current.focus(); document.execCommand('selectAll', false); } }, [editing]);
  const commit = () => {
    setEditing(false);
    const t = ref.current?.innerText ?? value;
    onChange?.(el.id, t);
  };
  return (
    <div
      ref={ref}
      contentEditable={editing}
      suppressContentEditableWarning
      className={className}
      onDoubleClick={e => { e.stopPropagation(); setEditing(true); }}
      onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commit(); } if (e.key === 'Escape') { setEditing(false); } }}
      onMouseDown={e => { if (editing) e.stopPropagation(); }}
      style={{ outline: editing ? '1px solid #1677ff' : 'none', cursor: editing ? 'text' : 'inherit' }}
    >
      {value}
    </div>
  );
}

// ── Source view stat row ──────────────────────────────────────
// ──────────────────────────────────────────────────────────────
// Line Animation Panel — for selected "线条" element
// ──────────────────────────────────────────────────────────────
type LineAnimType =
  | '线条颜色变化' | '流动速度变缓' | '流动速度增强'
  | '闪烁动画' | '显隐动画' | '颜色变化' | '旋转动画'
  | '位置动画' | '宽高变化' | '缩放变化';

const FLOW_ANIM_TYPES: LineAnimType[] = ['线条颜色变化', '流动速度变缓', '流动速度增强'];
const GENERIC_ANIM_TYPES: LineAnimType[] = ['闪烁动画', '显隐动画', '颜色变化', '旋转动画', '位置动画', '宽高变化', '缩放变化'];
type LineTriggerMode = '自动播放' | '数据驱动';
type LineCondOp = '大于' | '小于' | '等于' | '大于等于' | '小于等于';
interface LineAnimCondition {
  id: string;
  dataSource?: { type: string; config: Record<string, string> };
  op: LineCondOp;
  value: string;
}
interface LineAnimItem {
  id: string;
  name: string;
  expanded: boolean;
  animType: LineAnimType;
  // 颜色 / 流速
  colorFrom: string;
  colorTo: string;
  speed: number;
  // 闪烁
  blinkInterval: number;   // ms
  blinkMinOpacity: number; // 0-1
  // 显隐
  showHideMode: '显示' | '隐藏' | '交替';
  showHideDuration: number; // ms
  // 旋转
  rotateFrom: number;
  rotateTo: number;
  rotateLoop: boolean;
  // 位置
  posDx: number;
  posDy: number;
  // 宽高
  sizeW: number;
  sizeH: number;
  // 缩放
  scaleFrom: number;
  scaleTo: number;
  // 通用时长
  duration: number; // ms
  triggerMode: LineTriggerMode;
  triggerSource: string;
  conditions: LineAnimCondition[];
}

function LineAnimationPanel({ variant = 'flow' }: { variant?: 'flow' | 'generic' } = {}) {
  const [items, setItems] = useState<LineAnimItem[]>([]);
  const [dsModalCondId, setDsModalCondId] = useState<{ animId: string; condId: string } | null>(null);

  const animTypeOptions = variant === 'generic' ? GENERIC_ANIM_TYPES : FLOW_ANIM_TYPES;

  const addAnim = () => {
    const id = 'an_' + Math.random().toString(36).slice(2, 8);
    setItems(prev => [...prev, {
      id, name: `动画 ${prev.length + 1}`, expanded: true,
      animType: animTypeOptions[0],
      colorFrom: '#22d3ee', colorTo: '#f97316', speed: 3,
      blinkInterval: 600, blinkMinOpacity: 0.2,
      showHideMode: '交替', showHideDuration: 400,
      rotateFrom: 0, rotateTo: 360, rotateLoop: true,
      posDx: 0, posDy: 0,
      sizeW: 100, sizeH: 100,
      scaleFrom: 1, scaleTo: 1.2,
      duration: 800,
      triggerMode: '自动播放',
      triggerSource: '', conditions: [],
    }]);
  };
  const updateAnim = (id: string, patch: Partial<LineAnimItem>) =>
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...patch } : it));
  const deleteAnim = (id: string) =>
    setItems(prev => prev.filter(it => it.id !== id));
  const addCond = (animId: string) => {
    const cid = 'cd_' + Math.random().toString(36).slice(2, 8);
    setItems(prev => prev.map(it => it.id === animId
      ? { ...it, conditions: [...it.conditions, { id: cid, op: '大于', value: '' }] }
      : it));
  };
  const updateCond = (animId: string, condId: string, patch: Partial<LineAnimCondition>) =>
    setItems(prev => prev.map(it => it.id === animId
      ? { ...it, conditions: it.conditions.map(c => c.id === condId ? { ...c, ...patch } : c) }
      : it));
  const deleteCond = (animId: string, condId: string) =>
    setItems(prev => prev.map(it => it.id === animId
      ? { ...it, conditions: it.conditions.filter(c => c.id !== condId) }
      : it));

  const header = (
    <div className="flex items-center justify-between">
      <span className="text-xs text-[#c8dcf8]" style={{ fontWeight: 600 }}>动画</span>
      <button
        onClick={() => { /* TODO: download */ }}
        className="flex items-center gap-1 px-2 h-6 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/40 hover:bg-[#1677ff]/10">
        <Download className="w-3 h-3" />下载动画配置手册（PDF）
      </button>
    </div>
  );

  if (items.length === 0) {
    return (
      <div className="space-y-3">
        {header}
        <div className="text-[11px] text-[#4a6a96] leading-relaxed">
          支持多种动画形式（线条颜色变化、流动速度调整等），可通过数据绑定等方式灵活触发。
        </div>
        <button onClick={addAnim}
          className="w-full flex items-center justify-center gap-1.5 px-3 h-8 rounded text-xs text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90 shadow shadow-[#1677ff]/30">
          <Plus className="w-3.5 h-3.5" />添加动画
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {header}

        <div className="space-y-2">
          {items.map(it => (
            <div key={it.id} className="rounded border border-[#1a3a6e] bg-[#071629] overflow-hidden">
              <div className="flex items-center px-2 py-1.5 cursor-pointer hover:bg-[#0e1d38]"
                onClick={() => updateAnim(it.id, { expanded: !it.expanded })}>
                <span className="text-xs text-[#e8f4ff] flex-1">{it.name}</span>
                <button
                  onClick={e => { e.stopPropagation(); deleteAnim(it.id); }}
                  className="p-1 rounded text-[#ef4444] hover:bg-[#ef4444]/10">
                  <Trash2 className="w-3 h-3" />
                </button>
                {it.expanded
                  ? <ChevronDown className="w-3.5 h-3.5 text-[#4a6a96]" />
                  : <ChevronRight className="w-3.5 h-3.5 text-[#4a6a96]" />}
              </div>

              {it.expanded && (
                <div className="px-2.5 py-2 space-y-3 border-t border-[#1a3a6e]">
                  {/* 动画类型 */}
                  <div className="space-y-1">
                    <div className="text-[10px] text-[#4a6a96] tracking-wider">动画类型</div>
                    <select
                      value={it.animType}
                      onChange={e => updateAnim(it.id, { animType: e.target.value as LineAnimType })}
                      className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                      {animTypeOptions.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>

                  {/* 动画类型配置 */}
                  {it.animType === '线条颜色变化' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">颜色变化配置</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-12">起始色</span>
                        <input type="color" value={it.colorFrom}
                          onChange={e => updateAnim(it.id, { colorFrom: e.target.value })}
                          className="w-7 h-6 rounded bg-transparent border border-[#1a3a6e] cursor-pointer" />
                        <input value={it.colorFrom}
                          onChange={e => updateAnim(it.id, { colorFrom: e.target.value })}
                          className="flex-1 min-w-0 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-12">目标色</span>
                        <input type="color" value={it.colorTo}
                          onChange={e => updateAnim(it.id, { colorTo: e.target.value })}
                          className="w-7 h-6 rounded bg-transparent border border-[#1a3a6e] cursor-pointer" />
                        <input value={it.colorTo}
                          onChange={e => updateAnim(it.id, { colorTo: e.target.value })}
                          className="flex-1 min-w-0 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                      </div>
                      <div className="h-2 rounded" style={{ background: `linear-gradient(90deg, ${it.colorFrom}, ${it.colorTo})` }} />
                    </div>
                  )}
                  {(it.animType === '流动速度变缓' || it.animType === '流动速度增强') && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-[#4a6a96] tracking-wider">流速设置</span>
                        <span className="text-[10px] text-[#4a9eff]">{it.speed.toFixed(1)} x</span>
                      </div>
                      <input type="range" min={0.1} max={10} step={0.1} value={it.speed}
                        onChange={e => updateAnim(it.id, { speed: Number(e.target.value) })}
                        className="w-full accent-[#1677ff]" />
                      <div className="flex items-center gap-1.5">
                        {[0.5, 1, 2, 3, 5].map(v => (
                          <button key={v}
                            onClick={() => updateAnim(it.id, { speed: v })}
                            className={`flex-1 h-6 rounded text-[10px] border ${
                              Math.abs(it.speed - v) < 0.05
                                ? 'bg-[#1677ff]/15 border-[#1677ff] text-[#4a9eff]'
                                : 'bg-[#03142d] border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/50'
                            }`}>{v}x</button>
                        ))}
                      </div>
                      <div className="text-[10px] text-[#4a6a96]">
                        {it.animType === '流动速度变缓' ? '值越小流动越缓慢' : '值越大流动越迅速'}
                      </div>
                    </div>
                  )}

                  {/* 闪烁动画 */}
                  {it.animType === '闪烁动画' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">闪烁设置</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">闪烁周期</span>
                        <input type="number" min={50} step={50} value={it.blinkInterval}
                          onChange={e => updateAnim(it.id, { blinkInterval: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">ms</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">最低透明</span>
                        <input type="range" min={0} max={1} step={0.05} value={it.blinkMinOpacity}
                          onChange={e => updateAnim(it.id, { blinkMinOpacity: Number(e.target.value) })}
                          className="flex-1 accent-[#1677ff]" />
                        <span className="text-[10px] text-[#4a9eff] w-8 text-right">{it.blinkMinOpacity.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {/* 显隐动画 */}
                  {it.animType === '显隐动画' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">显隐设置</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">动作</span>
                        <select value={it.showHideMode}
                          onChange={e => updateAnim(it.id, { showHideMode: e.target.value as any })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                          <option>显示</option><option>隐藏</option><option>交替</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">过渡时长</span>
                        <input type="number" min={0} step={50} value={it.showHideDuration}
                          onChange={e => updateAnim(it.id, { showHideDuration: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">ms</span>
                      </div>
                    </div>
                  )}

                  {/* 颜色变化（通用） */}
                  {it.animType === '颜色变化' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">颜色变化配置</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-12">起始色</span>
                        <input type="color" value={it.colorFrom}
                          onChange={e => updateAnim(it.id, { colorFrom: e.target.value })}
                          className="w-7 h-6 rounded bg-transparent border border-[#1a3a6e] cursor-pointer" />
                        <input value={it.colorFrom}
                          onChange={e => updateAnim(it.id, { colorFrom: e.target.value })}
                          className="flex-1 min-w-0 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-12">目标色</span>
                        <input type="color" value={it.colorTo}
                          onChange={e => updateAnim(it.id, { colorTo: e.target.value })}
                          className="w-7 h-6 rounded bg-transparent border border-[#1a3a6e] cursor-pointer" />
                        <input value={it.colorTo}
                          onChange={e => updateAnim(it.id, { colorTo: e.target.value })}
                          className="flex-1 min-w-0 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                      </div>
                      <div className="h-2 rounded" style={{ background: `linear-gradient(90deg, ${it.colorFrom}, ${it.colorTo})` }} />
                    </div>
                  )}

                  {/* 旋转动画 */}
                  {it.animType === '旋转动画' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">旋转设置</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">起始角度</span>
                        <input type="number" value={it.rotateFrom}
                          onChange={e => updateAnim(it.id, { rotateFrom: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">°</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">目标角度</span>
                        <input type="number" value={it.rotateTo}
                          onChange={e => updateAnim(it.id, { rotateTo: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">°</span>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={it.rotateLoop}
                          onChange={e => updateAnim(it.id, { rotateLoop: e.target.checked })}
                          className="w-3 h-3 accent-[#1677ff]" />
                        <span className="text-[10px] text-[#c8dcf8]">循环旋转</span>
                      </label>
                    </div>
                  )}

                  {/* 位置动画 */}
                  {it.animType === '位置动画' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">位置偏移</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-10">ΔX</span>
                        <input type="number" value={it.posDx}
                          onChange={e => updateAnim(it.id, { posDx: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">px</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-10">ΔY</span>
                        <input type="number" value={it.posDy}
                          onChange={e => updateAnim(it.id, { posDy: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">px</span>
                      </div>
                    </div>
                  )}

                  {/* 宽高变化 */}
                  {it.animType === '宽高变化' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">目标尺寸</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-10">宽 W</span>
                        <input type="number" min={0} value={it.sizeW}
                          onChange={e => updateAnim(it.id, { sizeW: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">px</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-10">高 H</span>
                        <input type="number" min={0} value={it.sizeH}
                          onChange={e => updateAnim(it.id, { sizeH: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">px</span>
                      </div>
                    </div>
                  )}

                  {/* 缩放变化 */}
                  {it.animType === '缩放变化' && (
                    <div className="space-y-1.5 rounded bg-[#03142d] border border-[#1a3a6e] p-2">
                      <div className="text-[10px] text-[#4a6a96] tracking-wider">缩放设置</div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">起始缩放</span>
                        <input type="number" min={0} step={0.1} value={it.scaleFrom}
                          onChange={e => updateAnim(it.id, { scaleFrom: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">x</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8ba8c8] w-14">目标缩放</span>
                        <input type="number" min={0} step={0.1} value={it.scaleTo}
                          onChange={e => updateAnim(it.id, { scaleTo: Number(e.target.value) || 0 })}
                          className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                        <span className="text-[10px] text-[#4a6a96]">x</span>
                      </div>
                    </div>
                  )}

                  {/* 通用过渡时长 */}
                  {['闪烁动画','颜色变化','旋转动画','位置动画','宽高变化','缩放变化'].includes(it.animType) && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#4a6a96] tracking-wider w-14">动画时长</span>
                      <input type="number" min={0} step={50} value={it.duration}
                        onChange={e => updateAnim(it.id, { duration: Number(e.target.value) || 0 })}
                        className="flex-1 px-2 h-6 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
                      <span className="text-[10px] text-[#4a6a96]">ms</span>
                    </div>
                  )}

                  {/* 触发方式 */}
                  <div className="space-y-1">
                    <div className="text-[10px] text-[#4a6a96] tracking-wider">触发方式</div>
                    <select
                      value={it.triggerMode}
                      onChange={e => updateAnim(it.id, { triggerMode: e.target.value as LineTriggerMode })}
                      className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                      <option>自动播放</option>
                      <option>数据驱动</option>
                    </select>
                  </div>

                  {/* 数据驱动 */}
                  {it.triggerMode === '数据驱动' && (
                    <>
                      <div className="space-y-1">
                        <div className="text-[10px] text-[#4a6a96] tracking-wider">触发源</div>
                        <select
                          value={it.triggerSource}
                          onChange={e => updateAnim(it.id, { triggerSource: e.target.value })}
                          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                          <option value="">-- 选择数据源 --</option>
                          <option value="ds_realtime">实时数据接口</option>
                          <option value="ds_history">历史数据接口</option>
                          <option value="ds_alarm">告警数据接口</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[10px] text-[#4a6a96] tracking-wider">触发条件</div>
                        {it.conditions.length === 0 && (
                          <div className="text-[10px] text-[#4a6a96] py-1.5 text-center border border-dashed border-[#1a3a6e] rounded">
                            暂无触发条件
                          </div>
                        )}
                        {it.conditions.map(c => (
                          <div key={c.id} className="flex items-center gap-1">
                            <button
                              onClick={() => setDsModalCondId({ animId: it.id, condId: c.id })}
                              className="px-1.5 h-7 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/40 hover:bg-[#1677ff]/10 whitespace-nowrap">
                              {c.dataSource ? c.dataSource.type : '数据源'}
                            </button>
                            <select
                              value={c.op}
                              onChange={e => updateCond(it.id, c.id, { op: e.target.value as LineCondOp })}
                              className="px-1 h-7 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                              <option>大于</option><option>小于</option>
                              <option>等于</option><option>大于等于</option>
                              <option>小于等于</option>
                            </select>
                            <input
                              value={c.value}
                              onChange={e => updateCond(it.id, c.id, { value: e.target.value })}
                              placeholder="值"
                              className="flex-1 min-w-0 px-2 h-7 rounded text-[10px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
                            />
                            <button
                              onClick={() => deleteCond(it.id, c.id)}
                              className="p-1 rounded text-[#ef4444] hover:bg-[#ef4444]/10">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => addCond(it.id)}
                          className="w-full flex items-center justify-center gap-1 px-2 h-7 rounded text-[10px] text-[#4a9eff] border border-dashed border-[#1677ff]/40 hover:bg-[#1677ff]/10">
                          <Plus className="w-3 h-3" />添加触发条件
                        </button>
                      </div>
                    </>
                  )}

                  {/* 保存 / 模拟执行 */}
                  <div className="flex items-center gap-2 pt-1">
                    <button className="flex-1 px-3 h-7 rounded text-[11px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90">
                      保存
                    </button>
                    <button className="flex-1 px-3 h-7 rounded text-[11px] text-[#4a9eff] border border-[#1677ff]/40 hover:bg-[#1677ff]/10">
                      模拟执行
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <button onClick={addAnim}
          className="w-full flex items-center justify-center gap-1.5 px-3 h-8 rounded text-xs text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90 shadow shadow-[#1677ff]/30">
          <Plus className="w-3.5 h-3.5" />添加动画
        </button>
      </div>

      {dsModalCondId && (
        <DataSourceConfigModal
          onCancel={() => setDsModalCondId(null)}
          onConfirm={(ds) => {
            updateCond(dsModalCondId.animId, dsModalCondId.condId, { dataSource: ds });
            setDsModalCondId(null);
          }}
        />
      )}
    </>
  );
}

// ──────────────────────────────────────────────────────────────
// Data Source Config Modal
// ──────────────────────────────────────────────────────────────
const DS_GROUPS: Array<{ label: string; types: string[] }> = [
  { label: '数据库接口',     types: ['TDengine', 'InfluxDB', 'MySQL'] },
  { label: '网络数据接口',   types: ['HTTP'] },
  { label: '实时消息接口',   types: ['WebSocket', 'Kafka', 'MQTT'] },
  { label: '网络接口',       types: ['UDP', 'TCP'] },
];

function DataSourceConfigModal({ onCancel, onConfirm }: {
  onCancel: () => void;
  onConfirm: (ds: { type: string; config: Record<string, string> }) => void;
}) {
  const [type, setType] = useState<string>('TDengine');
  const [cfg, setCfg] = useState<Record<string, string>>({});

  const fieldsFor = (t: string): Array<{ key: string; label: string; placeholder?: string }> => {
    if (['TDengine', 'InfluxDB', 'MySQL'].includes(t)) {
      return [
        { key: 'host', label: '连接地址', placeholder: '127.0.0.1' },
        { key: 'port', label: '端口', placeholder: t === 'MySQL' ? '3306' : '6030' },
        { key: 'database', label: '数据库' },
        { key: 'user', label: '用户名' },
        { key: 'password', label: '密码' },
      ];
    }
    if (t === 'HTTP') return [
      { key: 'url', label: '请求地址', placeholder: 'https://...' },
      { key: 'method', label: '方法', placeholder: 'GET' },
      { key: 'token', label: '认证 Token' },
    ];
    if (t === 'WebSocket') return [
      { key: 'url', label: 'WS 地址', placeholder: 'ws://...' },
      { key: 'token', label: '认证 Token' },
    ];
    if (t === 'Kafka') return [
      { key: 'brokers', label: 'Brokers', placeholder: 'host1:9092,host2:9092' },
      { key: 'topic', label: 'Topic' },
      { key: 'group', label: '消费组' },
    ];
    if (t === 'MQTT') return [
      { key: 'host', label: 'Broker 地址' },
      { key: 'port', label: '端口', placeholder: '1883' },
      { key: 'topic', label: 'Topic' },
      { key: 'user', label: '用户名' },
      { key: 'password', label: '密码' },
    ];
    if (t === 'UDP' || t === 'TCP') return [
      { key: 'host', label: '主机' },
      { key: 'port', label: '端口' },
      { key: 'protocol', label: '协议定制（字节解析规则）', placeholder: '如：[2B head][4B ts][nB payload]' },
    ];
    return [];
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={onCancel}>
      <div className="w-[520px] max-h-[80vh] rounded-lg bg-[#0a1830] border border-[#1a3a6e] shadow-2xl flex flex-col"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1a3a6e]">
          <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>数据源配置</span>
          <button onClick={onCancel} className="p-1 rounded text-[#8ba8c8] hover:bg-[#1a3a6e]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {DS_GROUPS.map(g => (
            <div key={g.label} className="space-y-1.5">
              <div className="text-[11px] text-[#4a6a96] tracking-wider">{g.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {g.types.map(t => (
                  <button
                    key={t}
                    onClick={() => { setType(t); setCfg({}); }}
                    className={`px-3 h-7 rounded text-[11px] border transition-all ${
                      type === t
                        ? 'bg-[#1677ff]/15 border-[#1677ff] text-[#4a9eff]'
                        : 'bg-[#03142d] border-[#1a3a6e] text-[#c8dcf8] hover:border-[#1677ff]/50'
                    }`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="pt-2 border-t border-[#1a3a6e] space-y-2">
            <div className="text-[11px] text-[#c8dcf8]">{type} · 配置</div>
            {fieldsFor(type).map(f => (
              <div key={f.key} className="flex items-center gap-2">
                <span className="w-28 text-[11px] text-[#8ba8c8]">{f.label}</span>
                <input
                  value={cfg[f.key] ?? ''}
                  placeholder={f.placeholder}
                  onChange={e => setCfg(prev => ({ ...prev, [f.key]: e.target.value }))}
                  className="flex-1 px-2 h-7 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 py-2.5 border-t border-[#1a3a6e]">
          <button onClick={onCancel}
            className="px-4 h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#4a6a96]">
            取消
          </button>
          <button
            onClick={() => onConfirm({ type, config: cfg })}
            className="px-4 h-7 rounded text-[11px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90">
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Flow Animation Panel — for pipes and straight lines
// ──────────────────────────────────────────────────────────────
function FlowAnimPanel({ el, onUpdate }: {
  el: CanvasElement;
  onUpdate: (p: Partial<CanvasElement>) => void;
}) {
  const fc     = (el as any).flowColor   as string || '#22d3ee';
  const fdir   = (el as any).flowDir     as string || 'right';
  const fspeed = (el as any).flowSpeed   as number || 3;
  const fstyle = (el as any).flowStyle   as string || 'dashed';
  const fwidth = (el as any).flowWidth   as number || 3;
  const playing = !!(el as any).flowPlaying;

  const set = (k: string, v: any) => onUpdate({ [k]: v } as any);

  return (
    <div className="space-y-0 divide-y divide-[#1a3a6e]">

      {/* ① 流动颜色 */}
      <div className="py-3 space-y-2">
        <div className="text-[10px] text-[#4a6a96] tracking-wider">流动颜色</div>
        <div className="flex items-center gap-2">
          <input type="color" value={fc} onChange={e => set('flowColor', e.target.value)}
            className="w-8 h-8 rounded border border-[#1a3a6e] bg-transparent cursor-pointer shrink-0"/>
          <input value={fc} onChange={e => set('flowColor', e.target.value)}
            className="flex-1 px-2 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
        </div>
      </div>

      {/* ② 线条样式 */}
      <div className="py-3 space-y-2">
        <div className="text-[10px] text-[#4a6a96] tracking-wider">线条样式</div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['solid','dashed','dotted'] as const).map(s => (
            <button key={s} onClick={() => set('flowStyle', s)}
              className={`h-7 rounded text-[11px] border transition-all
                ${fstyle === s ? 'border-[#1677ff] bg-[#1677ff]/15 text-[#4a9eff]' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/60'}`}>
              {s === 'solid' ? '实线' : s === 'dashed' ? '虚线' : '点状'}
            </button>
          ))}
        </div>
      </div>

      {/* ③ 线条宽度 */}
      <div className="py-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-[10px] text-[#4a6a96] tracking-wider">线条宽度</div>
          <span className="text-xs text-[#c8dcf8]">{fwidth}px</span>
        </div>
        <input type="range" min={1} max={12} value={fwidth}
          onChange={e => set('flowWidth', Number(e.target.value))}
          className="w-full accent-[#1677ff]"/>
      </div>

      {/* ④ 流动速度 */}
      <div className="py-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-[10px] text-[#4a6a96] tracking-wider">流动速度</div>
          <span className="text-xs text-[#c8dcf8]">{fspeed}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#4a6a96] w-5 shrink-0">慢</span>
          <input type="range" min={1} max={10} value={fspeed}
            onChange={e => set('flowSpeed', Number(e.target.value))}
            className="flex-1 accent-[#1677ff]"/>
          <span className="text-[10px] text-[#4a6a96] w-5 shrink-0 text-right">快</span>
        </div>
      </div>

      {/* ⑤ 数据指向（流向控制） */}
      <div className="py-3 space-y-2">
        <div className="text-[10px] text-[#4a6a96] tracking-wider">数据指向</div>
        <div className="flex items-center gap-1">
          {/* ← 正向 */}
          <button onClick={() => set('flowDir', 'left')}
            title="反向流动"
            className={`flex-1 h-9 rounded flex items-center justify-center border transition-all
              ${fdir === 'left' ? 'border-[#1677ff] bg-[#1677ff]/15 text-[#4a9eff]' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/60'}`}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M14 9H4M4 9L8 5M4 9l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          {/* □ 停止 */}
          <button onClick={() => { set('flowDir', 'stop'); set('flowPlaying', false); }}
            title="停止"
            className={`flex-1 h-9 rounded flex items-center justify-center border transition-all
              ${fdir === 'stop' ? 'border-[#4a6a96] bg-[#4a6a96]/15 text-[#8ba8c8]' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#4a6a96]'}`}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="2" y="2" width="10" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.8"/>
            </svg>
          </button>
          {/* → 正向 */}
          <button onClick={() => set('flowDir', 'right')}
            title="正向流动"
            className={`flex-1 h-9 rounded flex items-center justify-center border transition-all
              ${fdir === 'right' ? 'border-[#1677ff] bg-[#1677ff]/15 text-[#4a9eff]' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/60'}`}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 9h10M14 9l-4-4M14 9l-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <div className="text-[10px] text-[#4a6a96] text-center">
          {fdir === 'left' ? '← 反向流动' : fdir === 'right' ? '→ 正向流动' : '■ 已停止'}
        </div>
      </div>

      {/* ⑥ 透明度 */}
      <div className="py-3 space-y-2">
        <div className="text-[10px] text-[#4a6a96] tracking-wider">流动透明度</div>
        <input type="range" min={10} max={100} defaultValue={80}
          className="w-full accent-[#1677ff]"/>
      </div>

      {/* ⑦ 底部操作按钮 */}
      <div className="pt-4 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onUpdate({ flowKeyframe: Date.now() } as any)}
            className="h-8 rounded text-xs border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] hover:bg-[#1677ff]/5 transition-all">
            添加帧
          </button>
          <button
            onClick={() => {
              if (fdir === 'stop') set('flowDir', 'right');
              set('flowPlaying', !playing);
            }}
            className={`h-8 rounded text-xs border transition-all
              ${playing
                ? 'border-[#ef4444]/50 text-[#ef4444] bg-[#ef4444]/10 hover:bg-[#ef4444]/20'
                : 'border-[#1677ff]/50 text-[#4a9eff] bg-[#1677ff]/10 hover:bg-[#1677ff]/20'}`}>
            {playing ? '停止运行' : '横向运行'}
          </button>
        </div>
        <button
          onClick={() => {
            set('flowColor', '#22d3ee');
            set('flowDir', 'right');
            set('flowSpeed', 3);
            set('flowStyle', 'dashed');
            set('flowWidth', 3);
            set('flowPlaying', false);
          }}
          className="w-full h-7 rounded text-[11px] text-[#4a6a96] border border-[#1a3a6e] hover:text-[#8ba8c8] hover:border-[#2a4a7e] transition-all">
          重置动画
        </button>
      </div>
    </div>
  );
}

function CtxItem({ label, onClick, danger }: { label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={e => { e.stopPropagation(); onClick(); }}
      className={`w-full text-left px-3 py-1.5 text-xs transition-all
        ${danger ? 'text-[#ef4444] hover:bg-[#ef4444]/10' : 'text-[#c8dcf8] hover:bg-[#1677ff]/10 hover:text-[#4a9eff]'}`}
    >
      {label}
    </button>
  );
}

function SourceStatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-[#1a3a6e]/50">
      <span className="text-[11px] text-[#4a6a96]">{label}</span>
      <span className="text-[11px] text-[#c8dcf8]">{value}</span>
    </div>
  );
}

// ── Script utilities (shared for event-tab script binding) ────
function parseFunctionNames(code: string): string[] {
  if (!code) return [];
  const names: string[] = [];
  for (const m of code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)) names.push(m[1]);
  for (const m of code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/g)) names.push(m[1]);
  return [...new Set(names)];
}

const SCRIPT_EVENT_TYPES = [
  { key: 'onClick',      label: '点击 (click)' },
  { key: 'onDblClick',   label: '双击 (dblclick)' },
  { key: 'onHover',      label: '移入 (mouseenter)' },
  { key: 'onLeave',      label: '移出 (mouseleave)' },
  { key: 'onDataUpdate', label: '数据更新' },
  { key: 'onLoad',       label: '加载完成' },
] as const;

// ── Flow animation keyframes injected once ────────────────────
const FLOW_STYLE = `
@keyframes flowMove    { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -38; } }
@keyframes flowMoveRev { from { stroke-dashoffset: 0; } to { stroke-dashoffset:  38; } }
@keyframes flowGlow    { 0%,100% { opacity: 0.3; } 50% { opacity: 0.9; } }
`;

// ═══════════════════════════════════════════════════════════════
export function Editor2DPage({ projectName, onBackHome }: Editor2DPageProps) {
  // ── name & UI state ──────────────────────────────────����───────
  const [name, setName] = useState(projectName);
  const [editingName, setEditingName] = useState(false);
  const [viewMode, setViewMode]   = useState<'design'|'source'>('design');
  const [sourceText, setSourceText]   = useState('');
  const [sourceError, setSourceError] = useState<string|null>(null);
  const [sourceCopied, setSourceCopied] = useState(false);
  const [publishOpen, setPublishOpen]   = useState(false);
  const [saveOpen, setSaveOpen]         = useState(false);
  const [saveAsTplName, setSaveAsTplName] = useState('');
  const [jsonViewOpen, setJsonViewOpen] = useState(false);
  const [jsonViewText, setJsonViewText] = useState('');
  const [jsonCopied, setJsonCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const importFileInputRef = useRef<HTMLInputElement>(null);

  // ── left panel ───────────────────────────────────────────────
  const [leftTab, setLeftTab]         = useState<LeftTab>('layers');
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [symbolCat, setSymbolCat]     = useState<SymbolCat>('pump');
  const [layerSearch, setLayerSearch] = useState('');
  const [layerFolders, setLayerFolders] = useState<{id:string;name:string;collapsed?:boolean}[]>([]);
  const [renamingFolder, setRenamingFolder] = useState<string|null>(null);

  // ── right panel ──────────────────────────────────────────────
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [rightTab, setRightTab] = useState<'style'|'data'|'event'|'script'|'animation'>('style');
  const [scriptModalOpen, setScriptModalOpen] = useState(false);
  const [elementScripts, setElementScripts] = useState<Record<string,string>>({});
  const [eventBindings, setEventBindings] = useState<Record<string, Record<string, string>>>({});

  // ── interaction relations ────────────────────────────────────
  const [interactionRelations, setInteractionRelations] = useState<import('./editor2d/InteractionRelationPanel').InteractionRelation[]>([]);
  const [showRelationGraph, setShowRelationGraph] = useState(false);

  // ── canvas ───────────────────────────────────────────────────
  const [zoom, setZoom]       = useState(39);
  const [canvasW, setCanvasW] = useState(1920);
  const [canvasH, setCanvasH] = useState(1080);
  const [canvasBg, setCanvasBg] = useState('#03142d');
  const [canvasBgImage, setCanvasBgImage] = useState<string | null>(null);
  const [canvasLocked, setCanvasLocked] = useState(false);
  const [elements, setElements]     = useState<CanvasElement[]>([]);
  const [selectedId, setSelectedId] = useState<string|null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // ── drawing tools / runtime / modals ─────────────────────────
  const [drawTool, setDrawTool] = useState<DrawTool>('select');
  const [previewMode, setPreviewMode] = useState(false);
  const [runtimeData] = useState<Record<string, any>>({ pressure: 12.5, flow: 320, temp: 23, alarm: false });
  const [vectorModalOpen, setVectorModalOpen] = useState(false);
  const [codeShapeModalOpen, setCodeShapeModalOpen] = useState(false);
  const [domPluginModalOpen, setDomPluginModalOpen] = useState(false);
  const [pendingPluginPos, setPendingPluginPos] = useState<{x:number;y:number}|null>(null);
  const [symbolAddMenuOpen, setSymbolAddMenuOpen] = useState(false);
  const svgImportInputRef = useRef<HTMLInputElement>(null);
  const runtimeCtx: DataContext = { data: runtimeData };

  const handleDrawCommit = useCallback((node: Editor2DNode) => {
    setElements(prev => [...prev, node as CanvasElement]);
    setSelectedId(node.id);
    setDrawTool('select');
  }, []);

  const handleSvgFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const text = String(ev.target?.result || '');
      const lower = file.name.toLowerCase();
      const result = lower.endsWith('.dxf') ? importDxfStub(file.name) : importSvgString(text);
      if (result.nodes.length === 0) { showToast('SVG 解析失败','error'); return; }
      setElements(prev => [...prev, ...(result.nodes as CanvasElement[])]);
      setSelectedId(result.nodes[result.nodes.length - 1].id);
      showToast(`已导入 ${result.nodes.length} 个节点`,'success');
    };
    reader.readAsText(file);
  };

  const handleTextEdit = (id: string, text: string) => {
    setElements(prev => prev.map(e => e.id === id ? { ...e, text } as CanvasElement : e));
  };

  const handleApplyAlign = (kind: AlignKind) => {
    const ids = new Set(selectedIds);
    if (selectedId) ids.add(selectedId);
    const subset = elements.filter(e => ids.has(e.id));
    if (subset.length < 2) return;
    const aligned = applyAlignment(subset as any, kind) as CanvasElement[];
    const map = new Map(aligned.map(n => [n.id, n]));
    setElements(prev => prev.map(e => map.get(e.id) ?? e));
  };

  const handleGroup = () => {
    const ids = new Set(selectedIds);
    if (selectedId) ids.add(selectedId);
    if (ids.size < 2) return;
    const gid = `grp-${Date.now()}`;
    setElements(prev => prev.map(e => ids.has(e.id) ? { ...e, groupId: gid } : e));
    showToast('已组合','success');
  };
  const handleUngroup = () => {
    const target = selectedId ? elements.find(e => e.id === selectedId) : null;
    const gid = target?.groupId;
    if (!gid) return;
    setElements(prev => prev.map(e => e.groupId === gid ? { ...e, groupId: undefined } : e));
    showToast('已解组','success');
  };

  // ── pages ────────────────────────────────────────────────────
  const [pages, setPages] = useState([{id:'p1',name:'页面 1'}]);
  const [currentPage, setCurrentPage] = useState('p1');

  // ── copy / context menu ──────────────────────────────────────
  const [copiedEl, setCopiedEl] = useState<CanvasElement|null>(null);
  const [contextMenu, setContextMenu] = useState<{x:number;y:number;elId:string|null}|null>(null);

  // ── marquee selection ────────────────────────────────────────
  const [marquee, setMarquee] = useState<{sx:number;sy:number;ex:number;ey:number}|null>(null);
  const marqueeRef = useRef<{sx:number;sy:number;ex:number;ey:number}|null>(null);
  const isMarqueeActive = useRef(false);

  // ── video embed ──────────────────────────────────────────────
  const [videoEmbedOpen, setVideoEmbedOpen] = useState(false);
  const [videoEmbedUrl, setVideoEmbedUrl] = useState('');
  const [pendingVideoPos, setPendingVideoPos] = useState<{x:number;y:number;w:number;h:number}|null>(null);

  // ── toasts & history ───────���─────────────────────────────────
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastRef   = useRef(0);
  const undoStack  = useRef<CanvasElement[][]>([]);
  const redoStack  = useRef<CanvasElement[][]>([]);

  // ── drag refs ────────────────────────────────────────────────
  const canvasRef   = useRef<HTMLDivElement>(null);
  const dragState   = useRef<{id:string;offsetX:number;offsetY:number}|null>(null);
  const resizeState = useRef<{id:string;handle:string;startMouseX:number;startMouseY:number;startX:number;startY:number;startW:number;startH:number}|null>(null);
  const rotateState = useRef<{id:string;cx:number;cy:number;startAngle:number;startRotation:number}|null>(null);
  const layerDragRef = useRef<{from:number}|null>(null);
  const [layerDragOver, setLayerDragOver] = useState<number|null>(null);

  const selectedEl = elements.find(e => e.id === selectedId) ?? null;
  const filteredLayers = layerSearch
    ? elements.filter(e => e.name.toLowerCase().includes(layerSearch.toLowerCase()))
    : elements;

  // ── helpers ──────────────────────────────────────────────────
  const showToast = useCallback((text: string, type: ToastMsg['type'] = 'info') => {
    const id = ++toastRef.current;
    setToasts(p => [...p, { id, text, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 2500);
  }, []);

  const pushHistory = useCallback((els: CanvasElement[]) => {
    undoStack.current.push(JSON.parse(JSON.stringify(els)));
    if (undoStack.current.length > 50) undoStack.current.shift();
    redoStack.current = [];
  }, []);

  const updateElements = useCallback((updater: (prev: CanvasElement[]) => CanvasElement[]) => {
    setElements(prev => { pushHistory(prev); return updater(prev); });
  }, [pushHistory]);

  // ── undo / redo ──────────────────────────────────────────────
  const handleUndo = () => {
    const prev = undoStack.current.pop();
    if (!prev) { showToast('没有可撤销的操作','info'); return; }
    redoStack.current.push(JSON.parse(JSON.stringify(elements)));
    setElements(prev); showToast('已撤销','success');
  };
  const handleRedo = () => {
    const next = redoStack.current.pop();
    if (!next) { showToast('没有可重做的操作','info'); return; }
    undoStack.current.push(JSON.parse(JSON.stringify(elements)));
    setElements(next); showToast('已重做','success');
  };

  // ── save ─────────────────────────────────────────────────────
  const handleSave = () => setSaveOpen(true);

  // ── preview ──────────────────────────────────────────────────
  const handlePreview = () => {
    const w = window.open('','_blank');
    if (w) {
      w.document.write(`<html><head><title>${name} - 预览</title><style>body{margin:0;background:#03142d;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:16px}h1{color:#4a9eff}</style></head><body><h1>${name}</h1><p>2D拓扑图预览 · ${canvasW}×${canvasH}</p><p style="color:#8ba8c8">元素 ${elements.length} 个</p></body></html>`);
      w.document.close();
    }
  };

  // ── source view serialize / apply ────────────────────────────
  const serializeView = (): string => JSON.stringify({ version:'1.0.0', name, canvas:{w:canvasW,h:canvasH,bg:canvasBg}, zoom, elements }, null, 2);

  const applySerialized = (text: string): {ok:boolean;error?:string} => {
    try {
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.elements)) return {ok:false,error:'JSON 缺少 elements 数组'};
      pushHistory(elements);
      if (data.name) setName(data.name);
      if (data.canvas?.bg) setCanvasBg(data.canvas.bg);
      if (typeof data.zoom==='number') setZoom(data.zoom);
      setElements(data.elements as CanvasElement[]);
      setSelectedId(null);
      return {ok:true};
    } catch(err:any) { return {ok:false,error:err.message||'JSON 解析失败'}; }
  };

  const toggleViewMode = () => {
    if (viewMode==='design') {
      setSourceText(serializeView()); setSourceError(null); setViewMode('source');
    } else {
      const r = applySerialized(sourceText);
      if (!r.ok) { setSourceError(r.error||'解析失败'); showToast(r.error||'解析失败','error'); return; }
      setSourceError(null); setViewMode('design'); showToast('已应用 JSON 配置','success');
    }
  };

  const handleCopySource = async () => {
    try { await navigator.clipboard.writeText(sourceText); setSourceCopied(true); setTimeout(()=>setSourceCopied(false),1500); }
    catch { showToast('复制失败','error'); }
  };
  const handleDownloadSource = () => {
    const blob = new Blob([sourceText],{type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=`${name||'view'}.json`; a.click();
    URL.revokeObjectURL(url);
  };
  const handleFormatSource = () => {
    try { setSourceText(JSON.stringify(JSON.parse(sourceText),null,2)); setSourceError(null); }
    catch(err:any) { setSourceError(err.message); }
  };

  // ── drag sidebar items ────────────────────────────────────────
  const onSidebarDragStart = (e: React.DragEvent, payload: any) => {
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const onCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('application/json');
    if (!data || !canvasRef.current) return;
    const payload = JSON.parse(data);
    const rect = canvasRef.current.getBoundingClientRect();
    const scale = zoom / 100;
    const x = Math.round((e.clientX - rect.left) / scale - (payload.dw||120)/2);
    const y = Math.round((e.clientY - rect.top)  / scale - (payload.dh||80)/2);
    // Video: open embed dialog instead of direct placement
    if (payload.type === 'video') {
      setPendingVideoPos({x:Math.max(0,x),y:Math.max(0,y),w:payload.dw||320,h:payload.dh||200});
      setVideoEmbedUrl('');
      setVideoEmbedOpen(true);
      return;
    }
    if (payload.type === 'plugin') {
      setPendingPluginPos({x:Math.max(0,x),y:Math.max(0,y)});
      setDomPluginModalOpen(true);
      return;
    }
    const newEl: CanvasElement = {
      id: `e2d-${Date.now()}`,
      name: payload.name, type: payload.type||'shape',
      x: Math.max(0, x), y: Math.max(0, y),
      w: payload.dw||120, h: payload.dh||80,
      locked:false, visible:true,
      bg: payload.bg||'#1677ff22', rotation:0,
      ...(payload.symbolCat ? {symbolCat:payload.symbolCat,symbolIdx:payload.symbolIdx,symbolColor:payload.symbolColor} : {}),
    };
    updateElements(prev => [...prev, newEl]);
    setSelectedId(newEl.id);
    showToast(`已添加「${payload.name}」`,'success');
  };

  const confirmVideoEmbed = () => {
    if (!pendingVideoPos) return;
    const newEl: CanvasElement = {
      id: `e2d-${Date.now()}`,
      name: '视频', type: 'video',
      x: pendingVideoPos.x, y: pendingVideoPos.y,
      w: pendingVideoPos.w, h: pendingVideoPos.h,
      locked:false, visible:true,
      bg: '#000', rotation:0,
      preview: videoEmbedUrl || undefined,
    };
    updateElements(prev => [...prev, newEl]);
    setSelectedId(newEl.id);
    setVideoEmbedOpen(false);
    setPendingVideoPos(null);
    showToast('视频已嵌入','success');
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setCanvasBgImage(ev.target!.result as string);
    reader.readAsDataURL(file);
    showToast('背景已上传', 'success');
  };

  const handleAddPage = () => {
    const id = `p${Date.now()}`;
    setPages(p=>[...p,{id,name:`页面 ${p.length+1}`}]);
    setCurrentPage(id);
  };

  // ── element mouse drag ────────────────────────────────────────
  const onElementMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
    if (el.locked) return;
    e.stopPropagation();
    setSelectedId(el.id);
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scale = zoom / 100;
    dragState.current = { id:el.id, offsetX:(e.clientX-rect.left)/scale-el.x, offsetY:(e.clientY-rect.top)/scale-el.y };
    pushHistory(elements);
  };

  const onResizeHandleMouseDown = (e: React.MouseEvent, el: CanvasElement, handle: string) => {
    e.stopPropagation(); e.preventDefault(); pushHistory(elements);
    resizeState.current = { id:el.id, handle, startMouseX:e.clientX, startMouseY:e.clientY, startX:el.x, startY:el.y, startW:el.w, startH:el.h };
  };

  const onRotateHandleMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
    e.stopPropagation(); e.preventDefault(); pushHistory(elements);
    const rect = canvasRef.current!.getBoundingClientRect();
    const scale = zoom / 100;
    const cx = rect.left + (el.x + el.w / 2) * scale;
    const cy = rect.top  + (el.y + el.h / 2) * scale;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
    rotateState.current = { id: el.id, cx, cy, startAngle, startRotation: el.rotation || 0 };
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      // Marquee selection drag
      if (isMarqueeActive.current && marqueeRef.current && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const scale = zoom / 100;
        const ex = (e.clientX - rect.left) / scale;
        const ey = (e.clientY - rect.top) / scale;
        const next = { ...marqueeRef.current, ex, ey };
        marqueeRef.current = next;
        setMarquee({ ...next });
        return;
      }
      if (rotateState.current) {
        const { id, cx, cy, startAngle, startRotation } = rotateState.current;
        const a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
        const next = Math.round(startRotation + (a - startAngle));
        setElements(p => p.map(el => el.id === id ? { ...el, rotation: next } : el));
        return;
      }
      if (resizeState.current) {
        const {id,handle,startMouseX,startMouseY,startX,startY,startW,startH} = resizeState.current;
        const scale = zoom/100;
        const dx=(e.clientX-startMouseX)/scale, dy=(e.clientY-startMouseY)/scale;
        let nx=startX,ny=startY,nw=startW,nh=startH;
        if (handle.includes('e')) nw=Math.max(20,startW+dx);
        if (handle.includes('w')) { nw=Math.max(20,startW-dx); nx=startX+startW-nw; }
        if (handle.includes('s')) nh=Math.max(20,startH+dy);
        if (handle.includes('n')) { nh=Math.max(20,startH-dy); ny=startY+startH-nh; }
        setElements(p=>p.map(el=>el.id===id?{...el,x:Math.round(nx),y:Math.round(ny),w:Math.round(nw),h:Math.round(nh)}:el));
        return;
      }
      if (!dragState.current||!canvasRef.current) return;
      const rect=canvasRef.current.getBoundingClientRect();
      const scale=zoom/100;
      const x=Math.round((e.clientX-rect.left)/scale-dragState.current.offsetX);
      const y=Math.round((e.clientY-rect.top)/scale-dragState.current.offsetY);
      setElements(p=>p.map(el=>el.id===dragState.current!.id?{...el,x,y}:el));
    };
    const onUp = (e: MouseEvent) => {
      // Finish marquee selection
      if (isMarqueeActive.current && marqueeRef.current) {
        const { sx, sy, ex, ey } = marqueeRef.current;
        const minX = Math.min(sx, ex), maxX = Math.max(sx, ex);
        const minY = Math.min(sy, ey), maxY = Math.max(sy, ey);
        // Only select if dragged at least 4px (avoid accidental click)
        if (maxX - minX > 4 || maxY - minY > 4) {
          setElements(prev => {
            const hit = prev.filter(el =>
              el.visible && !el.locked &&
              el.x < maxX && el.x + el.w > minX &&
              el.y < maxY && el.y + el.h > minY
            );
            if (hit.length > 0) {
              setSelectedIds(new Set(hit.map(e => e.id)));
              setSelectedId(hit[hit.length - 1].id);
            }
            return prev;
          });
        }
        isMarqueeActive.current = false;
        marqueeRef.current = null;
        setMarquee(null);
        return;
      }
      dragState.current=null; resizeState.current=null; rotateState.current=null;
    };
    window.addEventListener('mousemove',onMove); window.addEventListener('mouseup',onUp);
    return () => { window.removeEventListener('mousemove',onMove); window.removeEventListener('mouseup',onUp); };
  }, [zoom]);

  const toggleLayerVisible = (id:string) => setElements(p=>p.map(e=>e.id===id?{...e,visible:!e.visible}:e));
  const toggleLayerLock    = (id:string) => setElements(p=>p.map(e=>e.id===id?{...e,locked:!e.locked}:e));
  const deleteEl = (id:string) => { updateElements(p=>p.filter(e=>e.id!==id)); if(selectedId===id) setSelectedId(null); showToast('已删除','success'); };
  const updateSelected = (patch: Partial<CanvasElement>) => {
    if (!selectedId) return;
    setElements(p=>p.map(e=>e.id===selectedId?{...e,...patch}:e));
  };

  // ── context menu actions ──────────────────────────────────────
  const ctxCopy = () => {
    if (!contextMenu?.elId) return;
    const el = elements.find(e=>e.id===contextMenu.elId);
    if (el) { setCopiedEl(JSON.parse(JSON.stringify(el))); showToast('已复制','success'); }
    setContextMenu(null);
  };
  const ctxPaste = () => {
    if (!copiedEl || !canvasRef.current || !contextMenu) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scale = zoom/100;
    const x = Math.round((contextMenu.x - rect.left) / scale);
    const y = Math.round((contextMenu.y - rect.top) / scale);
    const newEl:CanvasElement = {...copiedEl, id:`e2d-${Date.now()}`, x:Math.max(0,x), y:Math.max(0,y)};
    updateElements(p=>[...p,newEl]);
    setSelectedId(newEl.id);
    setContextMenu(null);
    showToast('已粘贴','success');
  };
  const ctxGroup = () => {
    const ids = Array.from(selectedIds);
    if (ids.length < 2) return;
    const gid = `grp-${Date.now()}`;
    setElements(p=>p.map(e=>ids.includes(e.id)?{...e,groupId:gid}:e));
    setContextMenu(null);
    showToast(`已编组 ${ids.length} 个元素`,'success');
  };
  const ctxUngroup = () => {
    if (!contextMenu?.elId) return;
    const el = elements.find(e=>e.id===contextMenu.elId);
    if (!el?.groupId) return;
    const gid = el.groupId;
    setElements(p=>p.map(e=>e.groupId===gid?{...e,groupId:undefined}:e));
    setContextMenu(null);
    showToast('已解组','success');
  };
  const ctxMoveUp = () => {
    if (!contextMenu?.elId) return;
    const id = contextMenu.elId;
    setElements(p=>{const i=p.findIndex(e=>e.id===id);if(i>0){const a=[...p];[a[i-1],a[i]]=[a[i],a[i-1]];return a;}return p;});
    setContextMenu(null);
  };
  const ctxMoveDown = () => {
    if (!contextMenu?.elId) return;
    const id = contextMenu.elId;
    setElements(p=>{const i=p.findIndex(e=>e.id===id);if(i<p.length-1){const a=[...p];[a[i+1],a[i]]=[a[i],a[i+1]];return a;}return p;});
    setContextMenu(null);
  };
  const ctxToTop = () => {
    if (!contextMenu?.elId) return;
    const id = contextMenu.elId;
    setElements(p=>{const el=p.find(e=>e.id===id);return el?[...p.filter(e=>e.id!==id),el]:p;});
    setContextMenu(null);
  };
  const ctxToBottom = () => {
    if (!contextMenu?.elId) return;
    const id = contextMenu.elId;
    setElements(p=>{const el=p.find(e=>e.id===id);return el?[el,...p.filter(e=>e.id!==id)]:p;});
    setContextMenu(null);
  };
  const ctxDelete = () => {
    if (!contextMenu?.elId) return;
    deleteEl(contextMenu.elId);
    setContextMenu(null);
  };

  const onElementContextMenu = (e: React.MouseEvent, el: CanvasElement) => {
    e.preventDefault(); e.stopPropagation();
    setSelectedId(el.id);
    setContextMenu({x:e.clientX, y:e.clientY, elId:el.id});
  };

  const onCanvasContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (copiedEl) setContextMenu({x:e.clientX, y:e.clientY, elId:null});
  };

  // Start marquee on inner canvas background mousedown (elements stop propagation)
  const onCanvasInnerMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scale = zoom / 100;
    const sx = (e.clientX - rect.left) / scale;
    const sy = (e.clientY - rect.top) / scale;
    isMarqueeActive.current = true;
    marqueeRef.current = { sx, sy, ex: sx, ey: sy };
    setMarquee({ sx, sy, ex: sx, ey: sy });
    setSelectedId(null);
    setSelectedIds(new Set());
    setContextMenu(null);
  };

  const previewURL = `https://preview.example.com/2d/${name.replace(/\s+/g,'-').toLowerCase()}-${Math.random().toString(36).slice(2,8)}`;

  // ── alt-click multi-select ────────────────────────────────────
  const onElementMouseDownMulti = (e: React.MouseEvent, el: CanvasElement) => {
    if (e.altKey) {
      e.stopPropagation();
      setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(el.id)) next.delete(el.id); else next.add(el.id);
        return next;
      });
      setSelectedId(el.id);
    } else {
      setSelectedIds(new Set());
      onElementMouseDown(e, el);
    }
  };

  // ── keyboard shortcuts ────────────────────────────────────────
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey||e.metaKey) && e.key==='z') { e.preventDefault(); handleUndo(); }
      if ((e.ctrlKey||e.metaKey) && e.key==='y') { e.preventDefault(); handleRedo(); }
      if ((e.ctrlKey||e.metaKey) && e.key==='s') { e.preventDefault(); handleSave(); }
      if (e.key==='Delete'&&selectedId) { deleteEl(selectedId); }
      if (e.key==='Escape') { setContextMenu(null); setSelectedIds(new Set()); }
    };
    window.addEventListener('keydown',h);
    return () => window.removeEventListener('keydown',h);
  }, [selectedId, elements]);

  // ── derived: is current selection a flow element? ────────────
  const isLineEl = selectedEl && selectedEl.symbolCat === 'geometry' && selectedEl.symbolIdx === 8;
  const isFlowEl = selectedEl && (
    selectedEl.symbolCat === 'pipe' ||
    (selectedEl.symbolCat === 'geometry' && selectedEl.symbolIdx === 8)
  );

  // ═══════════════════════════════════════════════════════════════
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#03142d] text-[#e8f4ff] select-none">
      <style>{FLOW_STYLE}</style>

      {/* Toasts */}
      <div className="fixed top-4 right-4 z-[300] flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg shadow-xl text-sm pointer-events-auto transition-all
            ${t.type==='success'?'bg-[#0a2a1a] border border-[#22c55e]/40 text-[#22c55e]':t.type==='error'?'bg-[#2a0a0a] border border-[#ef4444]/40 text-[#ef4444]':'bg-[#0a1a2a] border border-[#1677ff]/40 text-[#4a9eff]'}`}>
            <Check className="w-4 h-4 shrink-0"/><span>{t.text}</span>
          </div>
        ))}
      </div>

      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="h-[60px] shrink-0 flex items-center justify-between px-4 bg-[#0e1d38] border-b border-[#1a3a6e]">
        {/* Left */}
        <div className="flex items-center gap-2">
          <button onClick={onBackHome}
            className="w-9 h-9 rounded-md flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all"
            title="返回首页">
            <Home className="w-4 h-4"/>
          </button>

          {editingName ? (
            <input autoFocus value={name} onChange={e=>setName(e.target.value)}
              onBlur={()=>setEditingName(false)} onKeyDown={e=>e.key==='Enter'&&setEditingName(false)}
              className="px-2 py-1 rounded bg-[#03142d] border border-[#1677ff] text-sm text-[#e8f4ff] outline-none w-[220px]"/>
          ) : (
            <span onDoubleClick={()=>setEditingName(true)}
              className="px-2 py-1 text-sm text-[#e8f4ff] cursor-text hover:bg-[#1a3a6e]/40 rounded" title="双击修改">
              {name}
            </span>
          )}

          <div className="h-4 w-px bg-[#1a3a6e] mx-1"/>

          <button onClick={handleUndo} title="撤销 Ctrl+Z"
            className="w-9 h-9 rounded-md flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all">
            <Undo2 className="w-4 h-4"/>
          </button>
          <button onClick={handleRedo} title="重做 Ctrl+Y"
            className="w-9 h-9 rounded-md flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all">
            <Redo2 className="w-4 h-4"/>
          </button>

          <button onClick={handleSave}
            className="flex items-center gap-1.5 px-3 h-9 rounded-md text-sm text-[#4a9eff] bg-[#1677ff]/10 border border-[#1677ff]/30 hover:bg-[#1677ff]/20 transition-all">
            <Save className="w-4 h-4"/>保存
          </button>

          <button onClick={()=>{ setImportText(''); setImportError(null); setImportOpen(true); }}
            title="从 JSON 文本导入页面"
            className="flex items-center gap-1.5 px-3 h-9 rounded-md text-sm text-[#a855f7] bg-[#a855f7]/10 border border-[#a855f7]/30 hover:bg-[#a855f7]/20 transition-all">
            <Upload className="w-4 h-4"/>导入
          </button>

          <div className="ml-3 flex items-center gap-2 px-2.5 h-8 rounded-md bg-[#03142d] border border-[#1a3a6e] text-xs text-[#8ba8c8]">
            <Search className="w-3 h-3"/>
            <span>搜索组件</span>
            <span className="ml-2 text-[10px] text-[#4a6a96]">Ctrl+K</span>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          {/* 源码/界面 滑动切��� */}
          <div className="relative flex items-center h-9 rounded-lg bg-[#03142d] border border-[#1a3a6e] p-[3px]">
            <div className={`absolute top-[3px] h-[calc(100%-6px)] rounded-md transition-all duration-200 ease-in-out ${
              viewMode==='source'?'bg-[#a855f7]/20 border border-[#a855f7]/50':'bg-[#1a3a6e]'
            }`} style={{ width:'50%', left: viewMode==='design'?'3px':'calc(50%)' }}/>
            <button onClick={()=>{ if(viewMode==='source') toggleViewMode(); }} title="界面视图"
              className={`relative z-10 w-[52px] h-full flex items-center justify-center rounded-md transition-colors duration-200 ${viewMode==='design'?'text-[#4a9eff]':'text-[#4a6a96] hover:text-[#8ba8c8]'}`}>
              <Eye className="w-4 h-4"/>
            </button>
            <button onClick={()=>{ if(viewMode==='design') toggleViewMode(); }} title="源码视图"
              className={`relative z-10 w-[52px] h-full flex items-center justify-center rounded-md transition-colors duration-200 ${viewMode==='source'?'text-[#a855f7]':'text-[#4a6a96] hover:text-[#8ba8c8]'}`}>
              <Code2 className="w-4 h-4"/>
            </button>
          </div>

          <button onClick={handlePreview}
            className="flex items-center gap-1.5 px-4 h-9 rounded-md text-sm text-[#e8f4ff] bg-[#1a3a6e] hover:bg-[#2a4a7e] transition-all">
            <Eye className="w-4 h-4"/>预览
          </button>
          <button onClick={()=>setPublishOpen(true)}
            className="flex items-center gap-1.5 px-4 h-9 rounded-md text-sm text-white bg-[#1677ff] hover:bg-[#0958d9] transition-all">
            <Globe className="w-4 h-4"/>发布
          </button>
        </div>
      </header>

      {/* ── Body ───────────────────────────────────────────────── */}
      {viewMode === 'source' ? (
        /* ── Source View ── */
        <div className="flex-1 flex flex-col overflow-hidden bg-[#03142d]">
          <div className="h-10 shrink-0 flex items-center justify-between px-4 border-b border-[#1a3a6e] bg-[#0a1830]">
            <div className="flex items-center gap-2 text-xs text-[#c8dcf8]">
              <FileJson className="w-3.5 h-3.5 text-[#a855f7]"/>
              <span>源码视图</span>
              <span className="text-[#4a6a96]">·</span>
              <span className="text-[#4a6a96]">界面已序列化为 JSON 字符串，可直接编辑后应用</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleFormatSource} className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">格式化</button>
              <button onClick={handleCopySource} className="flex items-center gap-1 px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
                {sourceCopied?<ClipboardCheck className="w-3 h-3"/>:<Code2 className="w-3 h-3"/>}
                {sourceCopied?'已复制':'复制'}
              </button>
              <button onClick={handleDownloadSource} className="flex items-center gap-1 px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
                <Download className="w-3 h-3"/>下载
              </button>
              <button onClick={()=>{setSourceText(serializeView());setSourceError(null);showToast('已重置为当前界面 JSON','info');}} className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">重置</button>
              <button onClick={toggleViewMode} className="px-3 h-7 rounded text-[11px] text-white bg-[#1677ff] hover:bg-[#0958d9]">应用并返回界面</button>
            </div>
          </div>
          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 flex font-mono text-[12px] leading-[20px] overflow-auto scrollbar-thin">
              <div className="shrink-0 px-3 py-3 text-right text-[#4a6a96] select-none border-r border-[#1a3a6e] bg-[#0a1830]" aria-hidden>
                {sourceText.split('\n').map((_,i) => <div key={i}>{i+1}</div>)}
              </div>
              <textarea value={sourceText} onChange={e=>{setSourceText(e.target.value);if(sourceError)setSourceError(null);}}
                spellCheck={false}
                className="flex-1 px-4 py-3 bg-[#03142d] text-[#c8dcf8] outline-none resize-none whitespace-pre"/>
            </div>
            <div className="w-[320px] shrink-0 border-l border-[#1a3a6e] bg-[#0a1830] p-4 overflow-y-auto scrollbar-thin">
              <div className="text-xs text-[#c8dcf8] mb-3" style={{fontWeight:600}}>视图概览</div>
              <SourceStatRow label="界面名称" value={name}/>
              <SourceStatRow label="画布尺寸" value={`${canvasW} × ${canvasH}`}/>
              <SourceStatRow label="元素数量" value={String(elements.length)}/>
              <SourceStatRow label="JSON 字节" value={`${new Blob([sourceText]).size} B`}/>
              <SourceStatRow label="行数" value={String(sourceText.split('\n').length)}/>
              <div className="mt-5 mb-2 text-xs text-[#c8dcf8]" style={{fontWeight:600}}>说明</div>
              <ul className="text-[11px] text-[#8ba8c8] leading-relaxed list-disc pl-4 space-y-1.5">
                <li>编辑 JSON 后点击「应用并返回界面」即可反序列化到画布</li>
                <li>JSON 必须包含 <code className="px-1 rounded bg-[#03142d] text-[#4a9eff]">elements</code> 数组</li>
                <li>支持「下载」导出与跨项目导入</li>
                <li>「格式化」会按 2 空格缩进重新排版</li>
              </ul>
              {sourceError && (
                <div className="mt-4 px-3 py-2.5 rounded bg-[#ff4d4f]/10 border border-[#ff4d4f]/40 text-[11px] text-[#ff4d4f] leading-relaxed">
                  <div style={{fontWeight:600}} className="mb-1">解析失败</div>{sourceError}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ── Design View ── */
        <div className="flex flex-1 overflow-hidden">

          {/* Left tab rail */}
          <div className="w-[64px] shrink-0 flex flex-col items-center py-3 gap-1 bg-[#0e1d38] border-r border-[#1a3a6e]">
            {([
              {key:'layers'  as LeftTab, label:'图层', icon:LayersIcon},
              {key:'symbols' as LeftTab, label:'图元', icon:Shapes},
              {key:'widgets' as LeftTab, label:'组件', icon:LayoutGrid},
            ] as const).map(t => {
              const Icon = t.icon;
              const active = leftTab===t.key && !leftCollapsed;
              return (
                <button key={t.key} onClick={()=>{
                  if(leftTab===t.key&&!leftCollapsed) setLeftCollapsed(true);
                  else { setLeftTab(t.key); setLeftCollapsed(false); }
                }} className={`w-12 h-14 flex flex-col items-center justify-center gap-1 rounded-lg transition-all
                  ${active?'bg-[#1677ff]/15 text-[#4a9eff]':'text-[#8ba8c8] hover:bg-[#1677ff]/8 hover:text-[#c8dcf8]'}`}>
                  <Icon className="w-4 h-4"/><span className="text-[10px]">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Left panel */}
          <aside className={`shrink-0 flex flex-col bg-[#0a1830] border-r border-[#1a3a6e] transition-all duration-200 ${leftCollapsed?'w-0 border-r-0 overflow-hidden':'w-[208px]'}`}>

            {/* LAYERS */}
            {leftTab==='layers' && (<>
              <div className="p-3 border-b border-[#1a3a6e]">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-[#4a6a96] tracking-wider">图层</div>
                  <button
                    title="新建分组"
                    onClick={()=>{
                      const id=`fld-${Date.now()}`;
                      setLayerFolders(p=>[...p,{id,name:'新建分组',collapsed:false}]);
                      setRenamingFolder(id);
                    }}
                    className="text-[#4a6a96] hover:text-[#4a9eff] flex items-center gap-1 text-[10px]">
                    <FolderPlus className="w-3.5 h-3.5"/>新建分组
                  </button>
                </div>
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#4a6a96]"/>
                  <input value={layerSearch} onChange={e=>setLayerSearch(e.target.value)} placeholder="搜索图层"
                    className="w-full pl-7 pr-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff]"/>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
                {(() => {
                  const renderLayer = (el: CanvasElement, idx: number, indented: boolean) => (
                    <div key={el.id} draggable
                      onDragStart={()=>{layerDragRef.current={from:idx};}}
                      onDragOver={e=>{e.preventDefault();setLayerDragOver(idx);}}
                      onDrop={e=>{
                        e.stopPropagation();
                        if(layerDragRef.current){
                          const from=layerDragRef.current.from;
                          setElements(p=>{const c=[...p];const[item]=c.splice(from,1);c.splice(idx,0,item);return c;});
                          layerDragRef.current=null; setLayerDragOver(null);
                        }
                      }}
                      onDragEnd={()=>{layerDragRef.current=null;setLayerDragOver(null);}}
                      onClick={()=>setSelectedId(el.id)}
                      className={`flex items-center gap-1.5 mx-1.5 px-2 py-1.5 rounded cursor-pointer transition-all
                        ${indented?'ml-5':''}
                        ${selectedId===el.id?'bg-[#1677ff]/20 text-[#4a9eff]':'text-[#c8dcf8] hover:bg-[#1677ff]/8'}
                        ${layerDragOver===idx?'border-t border-[#1677ff]':''}`}>
                      <div className={`w-2 h-2 rounded-full shrink-0 ${el.type==='chart'?'bg-[#1677ff]':el.type==='symbol'?'bg-[#22c55e]':el.type==='video'?'bg-[#f97316]':'bg-[#8ba8c8]'}`}/>
                      <span className="flex-1 text-xs truncate">{el.name}</span>
                      <button onClick={e=>{e.stopPropagation();toggleLayerVisible(el.id);}} className="text-[#4a6a96] hover:text-[#c8dcf8]">
                        {el.visible?<Eye className="w-3 h-3"/>:<EyeOff className="w-3 h-3"/>}
                      </button>
                      <button onClick={e=>{e.stopPropagation();toggleLayerLock(el.id);}} className="text-[#4a6a96] hover:text-[#c8dcf8]">
                        {el.locked?<Lock className="w-3 h-3 text-[#eab308]"/>:<Unlock className="w-3 h-3"/>}
                      </button>
                    </div>
                  );
                  if (filteredLayers.length===0 && layerFolders.length===0) {
                    return <div className="px-3 py-6 text-xs text-[#4a6a96] text-center">{layerSearch?'无匹配图层':'暂无图层'}</div>;
                  }
                  // ungrouped first (top z-order on top, matching existing behaviour)
                  const ungrouped = filteredLayers
                    .map((el)=>({el, idx: elements.findIndex(e=>e.id===el.id)}))
                    .filter(({el}) => !el.layerFolderId || !layerFolders.some(f=>f.id===el.layerFolderId));
                  return (
                    <>
                      {layerFolders.map(folder => {
                        const items = filteredLayers
                          .map(el=>({el, idx: elements.findIndex(e=>e.id===el.id)}))
                          .filter(({el})=>el.layerFolderId===folder.id);
                        return (
                          <div key={folder.id}>
                            <div
                              onDragOver={e=>{e.preventDefault();}}
                              onDrop={e=>{
                                e.stopPropagation();
                                if(layerDragRef.current){
                                  const from=layerDragRef.current.from;
                                  const moving=elements[from];
                                  if(moving){
                                    setElements(p=>p.map(x=>x.id===moving.id?{...x,layerFolderId:folder.id}:x));
                                  }
                                  layerDragRef.current=null; setLayerDragOver(null);
                                }
                              }}
                              className="group flex items-center gap-1 mx-1.5 px-2 py-1.5 rounded text-[#c8dcf8] hover:bg-[#1677ff]/8">
                              <button onClick={()=>setLayerFolders(p=>p.map(f=>f.id===folder.id?{...f,collapsed:!f.collapsed}:f))} className="text-[#4a6a96] hover:text-[#c8dcf8]">
                                {folder.collapsed?<ChevronRight className="w-3 h-3"/>:<ChevronDown className="w-3 h-3"/>}
                              </button>
                              <Folder className="w-3 h-3 text-[#eab308]"/>
                              {renamingFolder===folder.id ? (
                                <input
                                  autoFocus
                                  defaultValue={folder.name}
                                  onBlur={e=>{const v=e.target.value.trim()||'分组';setLayerFolders(p=>p.map(f=>f.id===folder.id?{...f,name:v}:f));setRenamingFolder(null);}}
                                  onKeyDown={e=>{if(e.key==='Enter')(e.target as HTMLInputElement).blur();if(e.key==='Escape')setRenamingFolder(null);}}
                                  className="flex-1 text-xs bg-[#03142d] border border-[#1677ff] rounded px-1 outline-none text-[#e8f4ff]"/>
                              ) : (
                                <span onDoubleClick={()=>setRenamingFolder(folder.id)} className="flex-1 text-xs truncate">{folder.name}</span>
                              )}
                              <span className="text-[10px] text-[#4a6a96]">{items.length}</span>
                              <button
                                onClick={()=>{
                                  setLayerFolders(p=>p.filter(f=>f.id!==folder.id));
                                  setElements(p=>p.map(x=>x.layerFolderId===folder.id?{...x,layerFolderId:undefined}:x));
                                }}
                                className="opacity-0 group-hover:opacity-100 text-[#4a6a96] hover:text-[#ef4444]">
                                <Trash2 className="w-3 h-3"/>
                              </button>
                            </div>
                            {!folder.collapsed && items.map(({el,idx})=>renderLayer(el,idx,true))}
                          </div>
                        );
                      })}
                      {ungrouped.length>0 && layerFolders.length>0 && (
                        <div
                          onDragOver={e=>{e.preventDefault();}}
                          onDrop={e=>{
                            e.stopPropagation();
                            if(layerDragRef.current){
                              const from=layerDragRef.current.from;
                              const moving=elements[from];
                              if(moving){
                                setElements(p=>p.map(x=>x.id===moving.id?{...x,layerFolderId:undefined}:x));
                              }
                              layerDragRef.current=null;
                            }
                          }}
                          className="mx-1.5 mt-1 px-2 py-1 text-[10px] text-[#4a6a96]">未分组</div>
                      )}
                      {ungrouped.map(({el,idx})=>renderLayer(el,idx,false))}
                    </>
                  );
                })()}
              </div>
            </>)}

            {/* SYMBOLS */}
            {leftTab==='symbols' && (
              <div className="flex flex-1 overflow-hidden">
                <div className="w-[52px] shrink-0 border-r border-[#1a3a6e] py-2 flex flex-col items-center gap-0.5">
                  {SYMBOL_CATS.map(c=>{
                    const Icon=c.icon; const active=symbolCat===c.key;
                    return (
                      <button key={c.key} onClick={()=>setSymbolCat(c.key)}
                        className={`w-11 h-12 flex flex-col items-center justify-center gap-0.5 rounded-md transition-all
                          ${active?'bg-[#1677ff]/15 text-[#4a9eff]':'text-[#8ba8c8] hover:bg-[#1677ff]/8 hover:text-[#c8dcf8]'}`}>
                        <Icon className="w-3.5 h-3.5"/><span className="text-[9px]">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    {SYMBOL_ITEMS[symbolCat].map(item=>(
                      <div key={item.id} className="flex flex-col gap-0.5">
                        <div className="text-[9px] text-[#8ba8c8] truncate text-center">{item.name}</div>
                        <div draggable onDragStart={e=>onSidebarDragStart(e,{
                          type:'symbol', name:item.name,
                          bg: (symbolCat==='geometry' && item.id===8) ? 'transparent' : `${item.color}22`,
                          dw: (symbolCat==='geometry' && item.id===8) ? 200 : 120,
                          dh: (symbolCat==='geometry' && item.id===8) ? 20  : 80,
                          symbolCat, symbolIdx:item.id, symbolColor:item.color,
                        })} className="aspect-[4/3] rounded border border-[#1a3a6e] bg-gradient-to-br from-[#0a1f3e] to-[#071629] flex items-center justify-center cursor-grab hover:border-[#1677ff] hover:shadow-md hover:shadow-[#1677ff]/20 transition-all overflow-hidden">
                          <SymbolThumb cat={symbolCat} idx={item.id} color={item.color}/>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* WIDGETS */}
            {leftTab==='widgets' && (
              <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
                <div className="text-[10px] text-[#4a6a96] mb-2 px-1 tracking-wider">拖拽至画布使用</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {WIDGET_ITEMS.map((w,i)=>{
                    const Icon=w.icon;
                    return (
                      <div key={i} className="flex flex-col gap-0.5">
                        <div className="text-[9px] text-[#8ba8c8] truncate text-center leading-tight">{w.name}</div>
                        <div draggable onDragStart={e=>onSidebarDragStart(e,{
                          type:w.type, name:w.name, dw:w.dw, dh:w.dh,
                          bg:w.type==='chart'?'#0a1f3e':w.type==='shape'?`${w.color}22`:w.type==='video'?'#000':'#071629',
                        })} className="aspect-[4/3] rounded border border-[#1a3a6e] bg-gradient-to-br from-[#0a1f3e] to-[#071629] flex flex-col items-center justify-center gap-1 cursor-grab hover:border-[#1677ff] hover:shadow-md hover:shadow-[#1677ff]/20 transition-all overflow-hidden">
                          <Icon className="w-4 h-4" style={{color:w.color}}/>
                          {w.type==='chart'&&(
                            <div className="w-full px-1 flex items-end gap-0.5 h-4">
                              {[3,5,4,6,3,5].map((h,j)=>(
                                <div key={j} className="flex-1 rounded-sm" style={{height:`${h*2}px`,background:`${w.color}66`}}/>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>

          {/* ── Canvas ─────────────────────────────────────────── */}
          <main className="flex-1 flex flex-col overflow-hidden bg-[#071629]">

            {/* Canvas viewport */}
            <div className="flex-1 overflow-auto scrollbar-thin relative"
              onClick={()=>{ setSelectedId(null); setSelectedIds(new Set()); setContextMenu(null); }}
              onContextMenu={onCanvasContextMenu}>
              <div className="min-w-full min-h-full flex items-start justify-start p-12">
                <SvgCanvas
                  width={canvasW}
                  height={canvasH}
                  background={canvasBg}
                  backgroundImage={canvasBgImage}
                  zoom={zoom}
                  elements={elements}
                  selectedId={selectedId}
                  selectedIds={selectedIds}
                  marquee={marquee}
                  canvasRef={canvasRef}
                  renderWidget={el => <WidgetRender el={el as CanvasElement} onTextEdit={handleTextEdit}/>}
                  onCanvasInnerMouseDown={onCanvasInnerMouseDown}
                  onCanvasDrop={onCanvasDrop}
                  onElementMouseDown={(e,el)=>onElementMouseDownMulti(e, el as CanvasElement)}
                  onElementContextMenu={(e,el)=>onElementContextMenu(e, el as CanvasElement)}
                  onResizeHandleMouseDown={(e,el,h)=>onResizeHandleMouseDown(e, el as CanvasElement, h)}
                  onRotateHandleMouseDown={(e,el)=>onRotateHandleMouseDown(e, el as CanvasElement)}
                  drawTool={drawTool}
                  onDrawCommit={handleDrawCommit}
                  onDrawCancel={()=>setDrawTool('select')}
                  runtimeData={previewMode ? runtimeCtx : undefined}
                  onConnect={(from, to)=>{
                    const src = elements.find(e=>e.id===from.id);
                    if (!src) return;
                    const sa = (() => {
                      const m: Record<string,{x:number;y:number}> = {
                        n:{x:src.x+src.w/2,y:src.y}, s:{x:src.x+src.w/2,y:src.y+src.h},
                        e:{x:src.x+src.w,y:src.y+src.h/2}, w:{x:src.x,y:src.y+src.h/2},
                        ne:{x:src.x+src.w,y:src.y}, nw:{x:src.x,y:src.y},
                        se:{x:src.x+src.w,y:src.y+src.h}, sw:{x:src.x,y:src.y+src.h},
                      }; return m[from.key];
                    })();
                    let tx:number, ty:number, toRef:any;
                    if ('id' in to) {
                      const dst = elements.find(e=>e.id===to.id); if (!dst) return;
                      const m: Record<string,{x:number;y:number}> = {
                        n:{x:dst.x+dst.w/2,y:dst.y}, s:{x:dst.x+dst.w/2,y:dst.y+dst.h},
                        e:{x:dst.x+dst.w,y:dst.y+dst.h/2}, w:{x:dst.x,y:dst.y+dst.h/2},
                        ne:{x:dst.x+dst.w,y:dst.y}, nw:{x:dst.x,y:dst.y},
                        se:{x:dst.x+dst.w,y:dst.y+dst.h}, sw:{x:dst.x,y:dst.y+dst.h},
                      };
                      const p = m[to.key]; tx = p.x; ty = p.y;
                      toRef = { id: to.id, key: to.key };
                    } else { tx = to.x; ty = to.y; toRef = { x: tx, y: ty }; }
                    const minX = Math.min(sa.x, tx), minY = Math.min(sa.y, ty);
                    const maxX = Math.max(sa.x, tx), maxY = Math.max(sa.y, ty);
                    const sx = sa.x - minX, sy = sa.y - minY;
                    const ex = tx - minX,  ey = ty - minY;
                    const dx = ex - sx;
                    const d = `M${sx} ${sy} C${sx+dx*0.5} ${sy} ${ex-dx*0.5} ${ey} ${ex} ${ey}`;
                    const newEl: CanvasElement = {
                      id:`e2d-conn-${Date.now()}`, name:'连接',
                      type:'connector',
                      x: Math.round(minX), y: Math.round(minY),
                      w: Math.max(2, Math.round(maxX-minX)),
                      h: Math.max(2, Math.round(maxY-minY)),
                      locked:false, visible:true,
                      pathD: d, stroke:'#22d3ee', strokeWidth:2,
                      from: { id: from.id, key: from.key },
                      to: toRef,
                    } as any;
                    setElements(prev => [...prev, newEl]);
                  }}
                />
                {/* Multi-select alignment toolbar overlay */}
                {(() => {
                  const ids = new Set(selectedIds);
                  if (selectedId) ids.add(selectedId);
                  const subset = elements.filter(e => ids.has(e.id));
                  if (subset.length < 2) return null;
                  return (
                    <div className="absolute top-0 left-0 pointer-events-none" style={{ paddingLeft: 48, paddingTop: 48 }}>
                      <AlignmentToolbar selected={subset as any} zoom={zoom} onApply={handleApplyAlign}/>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Bottom Bar: page tabs + zoom controls */}
            <div className="h-10 shrink-0 flex items-center justify-between px-3 bg-[#0e1d38] border-t border-[#1a3a6e]">
              <div className="flex items-center gap-1">
                {pages.map(p=>(
                  <button key={p.id} onClick={()=>setCurrentPage(p.id)}
                    className={`px-3 h-7 rounded text-xs transition-all
                      ${currentPage===p.id?'bg-[#1677ff]/20 text-[#4a9eff]':'text-[#8ba8c8] hover:bg-[#1677ff]/10'}`}>
                    {p.name}
                  </button>
                ))}
                <button onClick={handleAddPage} className="w-7 h-7 rounded flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all" title="新增页面">
                  <Plus className="w-3.5 h-3.5"/>
                </button>
              </div>
              <div className="flex items-center gap-3 text-xs text-[#8ba8c8]">
                <div className="flex items-center gap-0.5 border-r border-[#1a3a6e] pr-3">
                  {([
                    { k:'select',   label:'选择',   icon:MousePointer2 },
                    { k:'pen',      label:'画笔',   icon:Wand2 },
                    { k:'polyline', label:'折线',   icon:GitBranch },
                    { k:'rect',     label:'矩形',   icon:Square },
                    { k:'ellipse',  label:'椭圆',   icon:Globe },
                  ] as { k: DrawTool; label: string; icon: React.ElementType }[]).map(t => (
                    <button key={t.k} onClick={()=>setDrawTool(t.k)} title={t.label}
                      className={`w-7 h-7 rounded flex items-center justify-center transition-all
                        ${drawTool===t.k?'bg-[#1677ff]/20 text-[#4a9eff]':'text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10'}`}>
                      <t.icon className="w-3.5 h-3.5"/>
                    </button>
                  ))}
                  <button onClick={()=>svgImportInputRef.current?.click()} title="导入 SVG / DXF"
                    className="w-7 h-7 rounded flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10">
                    <Upload className="w-3.5 h-3.5"/>
                  </button>
                  <input ref={svgImportInputRef} type="file" accept=".svg,.dxf,image/svg+xml" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleSvgFile(f); e.target.value=''; }}/>
                  <button onClick={()=>setPreviewMode(v=>!v)} title="运行/预览（执行事件与条件）"
                    className={`w-7 h-7 rounded flex items-center justify-center transition-all
                      ${previewMode?'bg-[#22c55e]/20 text-[#22c55e]':'text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10'}`}>
                    <Play className="w-3.5 h-3.5"/>
                  </button>
                </div>
                <span className="text-[10px] text-[#4a6a96]">Alt 多选 · 右键组合/解组</span>
                <button onClick={()=>setZoom(z=>Math.max(10,z-5))} className="w-6 h-6 flex items-center justify-center hover:text-[#4a9eff]">
                  <Minus className="w-3 h-3"/>
                </button>
                <span className="w-10 text-center">{zoom}%</span>
                <button onClick={()=>setZoom(z=>Math.min(200,z+5))} className="w-6 h-6 flex items-center justify-center hover:text-[#4a9eff]">
                  <Plus className="w-3 h-3"/>
                </button>
                <input type="range" min={10} max={200} value={zoom}
                  onChange={e=>setZoom(Number(e.target.value))}
                  className="w-28 accent-[#1677ff]"/>
                <button onClick={()=>setCanvasLocked(v=>!v)}
                  className={`w-7 h-7 rounded flex items-center justify-center transition-all
                    ${canvasLocked?'text-[#faad14] bg-[#faad14]/10':'text-[#8ba8c8] hover:text-[#4a9eff]'}`}>
                  {canvasLocked?<Lock className="w-3.5 h-3.5"/>:<Unlock className="w-3.5 h-3.5"/>}
                </button>
              </div>
            </div>
          </main>

          {/* ── Right Panel ───────────────────────────────────── */}
          <div className="relative flex">
            {/* Collapse toggle */}
            <button onClick={()=>setRightCollapsed(v=>!v)}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-20 -translate-x-full w-4 h-8 bg-[#0a1830] border border-[#1a3a6e] border-r-0 flex items-center justify-center text-[#4a6a96] hover:text-[#4a9eff] rounded-l transition-all">
              <ChevronRight className={`w-3 h-3 transition-transform ${rightCollapsed?'':'rotate-180'}`}/>
            </button>

            <aside className={`shrink-0 flex flex-col bg-[#0a1830] border-l border-[#1a3a6e] transition-all duration-200 ${rightCollapsed?'w-0 overflow-hidden':'w-[260px]'}`}>
              {selectedEl ? (<>
                {/* Element inspector tabs */}
                <div className="flex border-b border-[#1a3a6e] shrink-0">
                  {(['style','data','event','script','animation'] as const).map(tab=>(
                    <button key={tab} onClick={()=>setRightTab(tab)}
                      className={`flex-1 py-2 text-[11px] transition-all ${rightTab===tab?'text-[#4a9eff] border-b-2 border-[#1677ff]':'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
                      {tab==='style'?'样式':tab==='data'?'数据':tab==='event'?'事件':tab==='script'?'脚本':'动画'}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto scrollbar-thin p-3">
                  {rightTab==='style' && (
                    <div className="-m-3">
                      <StyleInspector
                        el={selectedEl}
                        onUpdate={patch=>updateSelected(patch as Partial<CanvasElement>)}
                        onAlign={(m: AlignMode)=>{
                          const map: Record<AlignMode, AlignKind> = {
                            'left':'left','right':'right','top':'top','bottom':'bottom',
                            'h-center':'hcenter','v-center':'vcenter',
                          };
                          handleApplyAlign(map[m]);
                        }}
                      />
                    </div>
                  )}
                  {rightTab==='data' && (
                    <div className="-m-3"><DynamicDataPanel componentName={selectedEl.name}/></div>
                  )}
                  {rightTab==='event' && (() => {
                    const curScript = selectedId ? elementScripts[selectedId] : undefined;
                    const scriptFns = parseFunctionNames(curScript ?? '');
                    const curBindings = selectedId ? (eventBindings[selectedId] ?? {}) : {};
                    const setBinding = (evKey: string, fnName: string) => {
                      if (!selectedId) return;
                      setEventBindings(prev => ({
                        ...prev,
                        [selectedId]: { ...(prev[selectedId] ?? {}), [evKey]: fnName },
                      }));
                    };
                    return (
                      <EventTab2D
                        elId={selectedEl.id}
                        elName={selectedEl.name}
                        scriptFunctions={scriptFns}
                        eventBindings={curBindings}
                        onSetEventBinding={setBinding}
                      />
                    );
                  })()}
                  {rightTab==='script' && (
                    <div className="flex flex-col items-center justify-center py-8 space-y-4">
                      <div className="w-14 h-14 rounded-full bg-[#1677ff]/10 border border-[#1677ff]/30 flex items-center justify-center">
                        <FileCode2 className="w-7 h-7 text-[#4a9eff]"/>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-[#c8dcf8] mb-1">脚本逻辑</div>
                        <div className="text-[10px] text-[#4a6a96]">通过 JavaScript 自定义交互逻辑</div>
                      </div>
                      <button onClick={()=>setScriptModalOpen(true)}
                        className="flex items-center gap-1.5 px-4 h-8 rounded text-xs text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90 shadow-lg shadow-[#1677ff]/30">
                        <FileCode2 className="w-3.5 h-3.5"/>编写脚本
                      </button>
                      {selectedId && elementScripts[selectedId] && (
                        <div className="w-full px-3 py-2 rounded bg-[#071629] border border-[#1a3a6e]">
                          <div className="text-[10px] text-[#a5e075] mb-1">● 已绑定脚本 ({elementScripts[selectedId].split('\n').length} 行)</div>
                          <pre className="text-[10px] text-[#8ba8c8] font-mono max-h-24 overflow-hidden whitespace-pre-wrap">{elementScripts[selectedId].slice(0,160)}...</pre>
                        </div>
                      )}
                      <div className="w-full text-[10px] text-[#4a6a96] space-y-1 px-1">
                        <div>• 支持 JavaScript ES2022 语法与内置库</div>
                        <div>• 语法高亮、自动补全、错误提示</div>
                        <div>• 断点调试、单步执行、变量查看</div>
                        <div>• 调用 twin/api/data/element 平台 API</div>
                      </div>
                    </div>
                  )}
                  {rightTab==='animation' && (
                    isFlowEl ? (
                      <LineAnimationPanel key={selectedId!} variant="flow" />
                    ) : selectedEl ? (
                      <LineAnimationPanel key={selectedId!} variant="generic" />
                    ) : (
                      /* ── Generic Animation Panel ── */
                      <div className="space-y-4">
                        <div>
                          <div className="text-[10px] text-[#4a6a96] mb-2 tracking-wider">入场动画</div>
                          <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                            <option>无</option><option>淡入</option><option>从左滑入</option>
                            <option>从右滑入</option><option>从上滑入</option><option>从下滑入</option>
                            <option>缩放进入</option><option>旋转进入</option>
                          </select>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#4a6a96] mb-2 tracking-wider">出场动画</div>
                          <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                            <option>无</option><option>淡出</option><option>向左滑出</option>
                            <option>向右滑出</option><option>缩小消失</option><option>旋转消失</option>
                          </select>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#4a6a96] mb-1.5 tracking-wider">持续时长</div>
                          <div className="flex items-center gap-2">
                            <input type="range" min={100} max={3000} step={100} defaultValue={500}
                              className="flex-1 accent-[#1677ff]"/>
                            <span className="text-xs text-[#c8dcf8] w-12 text-right">500ms</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#4a6a96] mb-2 tracking-wider">缓动曲线</div>
                          <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]">
                            <option>线性 (linear)</option><option>缓入 (ease-in)</option>
                            <option>缓出 (ease-out)</option><option>缓入缓出 (ease-in-out)</option>
                            <option>弹性 (spring)</option>
                          </select>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#4a6a96] mb-2 tracking-wider">循环动画</div>
                          <div className="space-y-1.5">
                            {['呼吸闪烁','流动光效','跳动脉冲','旋转扫描'].map(anim=>(
                              <button key={anim} className="w-full text-left px-3 py-2 rounded border border-[#1a3a6e] text-xs text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] hover:bg-[#1677ff]/5 transition-all">
                                {anim}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </>) : (
                /* Canvas inspector when nothing selected */
                <>
                  <div className="flex items-center px-3 py-2.5 border-b border-[#1a3a6e] shrink-0">
                    <span className="text-xs text-[#c8dcf8]" style={{fontWeight:600}}>页面配置</span>
                  </div>
                  <div className="flex-1 overflow-y-auto scrollbar-thin">
                    {/* Dimensions */}
                    <div className="p-3 border-b border-[#1a3a6e]">
                      <div className="text-[10px] text-[#4a6a96] mb-2 tracking-wider">画布尺寸</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <div className="text-[10px] text-[#4a6a96] mb-1">宽度</div>
                          <input type="number" value={canvasW} onChange={e=>setCanvasW(Number(e.target.value))}
                            className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#4a6a96] mb-1">高度</div>
                          <input type="number" value={canvasH} onChange={e=>setCanvasH(Number(e.target.value))}
                            className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
                        </div>
                      </div>
                    </div>
                    {/* Background */}
                    <div className="p-3 border-b border-[#1a3a6e]">
                      <div className="text-[10px] text-[#4a6a96] mb-2 tracking-wider">背景设置</div>
                      <div className="flex items-center gap-2 mb-2">
                        <input type="color" value={canvasBg.startsWith('#')?canvasBg:'#03142d'}
                          onChange={e=>{setCanvasBg(e.target.value);setCanvasBgImage(null);}}
                          className="w-8 h-8 rounded border border-[#1a3a6e] bg-transparent cursor-pointer"/>
                        <input value={canvasBg} onChange={e=>setCanvasBg(e.target.value)}
                          className="flex-1 px-2 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
                      </div>
                      <label className="block mb-2 cursor-pointer">
                        <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload}/>
                        <div className="px-3 py-2 rounded text-xs text-center text-[#4a9eff] bg-[#1677ff]/10 border border-dashed border-[#1677ff]/40 hover:bg-[#1677ff]/20 transition-all flex items-center justify-center gap-1.5">
                          <Upload className="w-3.5 h-3.5"/>点击上传背景图片
                        </div>
                      </label>
                      {canvasBgImage && (
                        <div className="relative rounded overflow-hidden border border-[#1a3a6e] mb-2">
                          <img src={canvasBgImage} alt="背景" className="w-full h-16 object-cover"/>
                          <button onClick={()=>setCanvasBgImage(null)}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#a8071a]/80 flex items-center justify-center hover:bg-[#a8071a]">
                            <X className="w-3 h-3 text-white"/>
                          </button>
                        </div>
                      )}
                      <button onClick={()=>setCanvasBgImage(null)}
                        className="w-full h-7 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#ff4d4f] hover:text-[#ff4d4f] transition-all">
                        清除背景
                      </button>
                    </div>
                    {/* Fit mode */}
                    <div className="p-3">
                      <div className="text-[10px] text-[#4a6a96] mb-2 tracking-wider">适配方式</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[{k:'contain',l:'等比适应'},{k:'cover',l:'填充裁剪'},{k:'fill',l:'拉伸填充'},{k:'none',l:'原始尺寸'}].map(m=>(
                          <button key={m.k}
                            className="h-8 rounded text-xs border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] transition-all">
                            {m.l}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* ── Context Menu ──────────────────────────────────────── */}
      {contextMenu && (
        <div
          className="fixed z-[500] w-36 rounded-lg shadow-2xl py-1 border border-[#1a3a6e] bg-[#0d2347]"
          style={{left:contextMenu.x, top:contextMenu.y}}
          onClick={e=>e.stopPropagation()}
        >
          {contextMenu.elId && (<>
            <CtxItem label="复制" onClick={ctxCopy}/>
          </>)}
          {copiedEl && !contextMenu.elId && (
            <CtxItem label="粘贴" onClick={ctxPaste}/>
          )}
          {/* Group: only when 2+ elements alt-selected */}
          {selectedIds.size >= 2 && contextMenu.elId && (
            <CtxItem label="编组" onClick={ctxGroup}/>
          )}
          {/* Ungroup: only when element has groupId */}
          {contextMenu.elId && (() => {
            const el = elements.find(e=>e.id===contextMenu.elId);
            return el?.groupId ? <CtxItem label="解组" onClick={ctxUngroup}/> : null;
          })()}
          {contextMenu.elId && (
            <>
              <div className="h-px bg-[#1a3a6e] my-1"/>
              <CtxItem label="上移一层" onClick={ctxMoveUp}/>
              <CtxItem label="下移一层" onClick={ctxMoveDown}/>
              <CtxItem label="置顶" onClick={ctxToTop}/>
              <CtxItem label="置底" onClick={ctxToBottom}/>
              <div className="h-px bg-[#1a3a6e] my-1"/>
              <CtxItem label="删除" onClick={ctxDelete} danger/>
            </>
          )}
        </div>
      )}

      {/* ── Video Embed Dialog ─────────────────────────────────── */}
      {videoEmbedOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={()=>setVideoEmbedOpen(false)}>
          <div className="bg-[#0e1d38] border border-[#1a3a6e] rounded-xl p-6 w-[480px] shadow-2xl" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Play className="w-5 h-5 text-[#f97316]"/>
                <span className="text-base text-[#e8f4ff]" style={{fontWeight:600}}>视频嵌入</span>
              </div>
              <button onClick={()=>setVideoEmbedOpen(false)} className="w-8 h-8 rounded-md flex items-center justify-center text-[#8ba8c8] hover:bg-[#1677ff]/10 hover:text-[#4a9eff]">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <div className="space-y-4">
              <div className="px-3 py-2.5 rounded bg-[#f97316]/10 border border-[#f97316]/30 text-[12px] text-[#fb923c] leading-relaxed">
                支持 RTSP / HLS / MP4 / WebRTC 等格式的视频流或文件地址，也可留空后在属性面板中填写。
              </div>
              <div>
                <div className="text-xs text-[#8ba8c8] mb-1.5">视频地址 <span className="text-[#4a6a96]">（可选）</span></div>
                <input
                  value={videoEmbedUrl}
                  onChange={e=>setVideoEmbedUrl(e.target.value)}
                  placeholder="如：rtsp://192.168.1.1:554/stream 或 https://example.com/video.mp4"
                  className="w-full px-3 h-9 rounded-lg bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#f97316] text-sm placeholder:text-[#4a6a96]"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['rtsp://','rtmp://','https://'].map(prefix=>(
                  <button key={prefix} onClick={()=>setVideoEmbedUrl(prefix)}
                    className="h-7 rounded text-xs border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#f97316] hover:text-[#fb923c] transition-all">
                    {prefix}
                  </button>
                ))}
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={()=>setVideoEmbedOpen(false)} className="flex-1 h-9 rounded-lg border border-[#1a3a6e] text-sm text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] transition-all">取消</button>
                <button onClick={confirmVideoEmbed} className="flex-1 h-9 rounded-lg bg-[#f97316] hover:bg-[#ea6c0a] text-sm text-white transition-all">确认嵌入</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Publish Modal ─────────────────────────────────────── */}
      {publishOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={()=>setPublishOpen(false)}>
          <div className="bg-[#0e1d38] border border-[#1a3a6e] rounded-xl p-6 w-[480px] shadow-2xl" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#1677ff]"/>
                <span className="text-base text-[#e8f4ff]" style={{fontWeight:600}}>发布 2D 拓扑图</span>
              </div>
              <button onClick={()=>setPublishOpen(false)} className="w-8 h-8 rounded-md flex items-center justify-center text-[#8ba8c8] hover:bg-[#1677ff]/10 hover:text-[#4a9eff]">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <div className="space-y-4">
              <div className="px-4 py-3 rounded-lg bg-[#03142d] border border-[#1a3a6e]">
                <div className="text-[11px] text-[#4a6a96] mb-1">发布地址</div>
                <div className="text-sm text-[#4a9eff] break-all">{previewURL}</div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs text-[#8ba8c8]">
                <div className="px-3 py-2 rounded bg-[#03142d] border border-[#1a3a6e]"><span className="text-[#4a6a96]">画布尺寸</span><br/>{canvasW}×{canvasH}</div>
                <div className="px-3 py-2 rounded bg-[#03142d] border border-[#1a3a6e]"><span className="text-[#4a6a96]">元素数量</span><br/>{elements.length} 个</div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={()=>setPublishOpen(false)} className="flex-1 h-9 rounded-lg border border-[#1a3a6e] text-sm text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] transition-all">取消</button>
                <button onClick={()=>{showToast('发布成功！','success');setPublishOpen(false);}} className="flex-1 h-9 rounded-lg bg-[#1677ff] hover:bg-[#0958d9] text-sm text-white transition-all">确认发布</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Save Modal ────────────────────────────────────────── */}
      {saveOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={()=>setSaveOpen(false)}>
          <div className="bg-[#0e1d38] border border-[#1a3a6e] rounded-xl p-6 w-[400px] shadow-2xl" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Save className="w-5 h-5 text-[#1677ff]"/>
                <span className="text-base text-[#e8f4ff]" style={{fontWeight:600}}>保存项目</span>
              </div>
              <button onClick={()=>setSaveOpen(false)} className="w-8 h-8 rounded-md flex items-center justify-center text-[#8ba8c8] hover:bg-[#1677ff]/10">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-xs text-[#4a6a96] mb-1.5">项目名称</div>
                <input value={name} onChange={e=>setName(e.target.value)}
                  className="w-full px-3 h-9 rounded-lg bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff] text-sm"/>
              </div>
              <div>
                <div className="text-xs text-[#4a6a96] mb-1.5">另存为模版（可选）</div>
                <input value={saveAsTplName} onChange={e=>setSaveAsTplName(e.target.value)} placeholder="留空则不保存为模版"
                  className="w-full px-3 h-9 rounded-lg bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff] text-sm placeholder:text-[#4a6a96]"/>
              </div>
              <button onClick={()=>{ setJsonViewText(serializeView()); setJsonCopied(false); setJsonViewOpen(true); }}
                className="w-full h-9 rounded-lg border border-[#a855f7]/40 text-sm text-[#a855f7] hover:bg-[#a855f7]/10 transition-all">
                <div className="flex items-center justify-center gap-1.5"><FileJson className="w-4 h-4"/>保存为 JSON 文本</div>
              </button>
              <div className="flex gap-3 pt-2">
                <button onClick={()=>setSaveOpen(false)} className="flex-1 h-9 rounded-lg border border-[#1a3a6e] text-sm text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] transition-all">取消</button>
                <button onClick={()=>{showToast('保存成功','success');setSaveOpen(false);setSaveAsTplName('');}} className="flex-1 h-9 rounded-lg bg-[#1677ff] hover:bg-[#0958d9] text-sm text-white transition-all">
                  <div className="flex items-center justify-center gap-1.5"><Save className="w-4 h-4"/>保存</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── JSON View Modal ──────────────────────────────────── */}
      {jsonViewOpen && (
        <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={()=>setJsonViewOpen(false)}>
          <div className="bg-[#0e1d38] border border-[#1a3a6e] rounded-xl p-5 w-[640px] max-h-[80vh] flex flex-col shadow-2xl" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FileJson className="w-5 h-5 text-[#a855f7]"/>
                <span className="text-base text-[#e8f4ff]" style={{fontWeight:600}}>页面 JSON 文本</span>
              </div>
              <button onClick={()=>setJsonViewOpen(false)} className="w-8 h-8 rounded-md flex items-center justify-center text-[#8ba8c8] hover:bg-[#1677ff]/10">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <textarea readOnly value={jsonViewText}
              className="flex-1 min-h-[240px] px-3 py-2 rounded-lg bg-[#03142d] border border-[#1a3a6e] text-[11px] text-[#c8dcf8] font-mono outline-none resize-none"/>
            <div className="flex gap-3 pt-3">
              <button
                onClick={async ()=>{
                  try { await navigator.clipboard.writeText(jsonViewText); setJsonCopied(true); showToast('已复制到剪贴板','success'); setTimeout(()=>setJsonCopied(false),1500); }
                  catch { showToast('复制失败','error'); }
                }}
                className="flex-1 h-9 rounded-lg border border-[#1a3a6e] text-sm text-[#8ba8c8] hover:border-[#a855f7] hover:text-[#a855f7] transition-all">
                <div className="flex items-center justify-center gap-1.5">
                  {jsonCopied ? <ClipboardCheck className="w-4 h-4"/> : <Copy className="w-4 h-4"/>}
                  {jsonCopied ? '已复制' : '复制 JSON'}
                </div>
              </button>
              <button
                onClick={()=>{
                  const blob = new Blob([jsonViewText], { type:'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url; a.download = `${name||'scene'}.json`;
                  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
                  showToast('已下载 JSON 文件','success');
                }}
                className="flex-1 h-9 rounded-lg bg-[#a855f7]/15 border border-[#a855f7]/40 text-sm text-[#a855f7] hover:bg-[#a855f7]/25 transition-all">
                <div className="flex items-center justify-center gap-1.5"><Download className="w-4 h-4"/>下载 .json</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Import Modal ─────────────────────────────────────── */}
      {importOpen && (
        <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={()=>setImportOpen(false)}>
          <div className="bg-[#0e1d38] border border-[#1a3a6e] rounded-xl p-5 w-[640px] max-h-[80vh] flex flex-col shadow-2xl" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#a855f7]"/>
                <span className="text-base text-[#e8f4ff]" style={{fontWeight:600}}>从 JSON 导入页面</span>
              </div>
              <button onClick={()=>setImportOpen(false)} className="w-8 h-8 rounded-md flex items-center justify-center text-[#8ba8c8] hover:bg-[#1677ff]/10">
                <X className="w-4 h-4"/>
              </button>
            </div>
            <div className="text-[11px] text-[#4a6a96] mb-2">粘贴页面 JSON 文本，或选择 .json 文件导入。导入将覆盖当前画布内容。</div>
            <div className="mb-2">
              <input ref={importFileInputRef} type="file" accept="application/json,.json" className="hidden"
                onChange={e=>{
                  const f = e.target.files?.[0]; if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => { setImportText(String(reader.result ?? '')); setImportError(null); };
                  reader.readAsText(f);
                  e.target.value = '';
                }}/>
              <button onClick={()=>importFileInputRef.current?.click()}
                className="px-3 h-7 rounded text-xs text-[#a855f7] border border-[#a855f7]/40 hover:bg-[#a855f7]/10">
                <span className="inline-flex items-center gap-1"><Upload className="w-3 h-3"/>选择 .json 文件</span>
              </button>
            </div>
            <textarea value={importText} onChange={e=>{ setImportText(e.target.value); setImportError(null); }}
              placeholder='例如：{ "version": "1.0.0", "name": "...", "canvas": { "w":1920, "h":1080 }, "elements": [...] }'
              className="flex-1 min-h-[220px] px-3 py-2 rounded-lg bg-[#03142d] border border-[#1a3a6e] text-[11px] text-[#c8dcf8] font-mono outline-none focus:border-[#a855f7] resize-none placeholder:text-[#4a6a96]"/>
            {importError && (
              <div className="mt-2 px-2 py-1.5 rounded text-[11px] text-[#ef4444] bg-[#ef4444]/10 border border-[#ef4444]/30">
                {importError}
              </div>
            )}
            <div className="flex gap-3 pt-3">
              <button onClick={()=>setImportOpen(false)} className="flex-1 h-9 rounded-lg border border-[#1a3a6e] text-sm text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] transition-all">取消</button>
              <button
                onClick={()=>{
                  const r = applySerialized(importText);
                  if (!r.ok) { setImportError(r.error || '导入失败'); return; }
                  setImportOpen(false); setImportText(''); setImportError(null);
                  showToast('已导入页面','success');
                }}
                className="flex-1 h-9 rounded-lg bg-[#a855f7] hover:bg-[#9333ea] text-sm text-white transition-all">
                <div className="flex items-center justify-center gap-1.5"><ClipboardCheck className="w-4 h-4"/>导入并渲染</div>
              </button>
            </div>
          </div>
        </div>
      )}

      <ScriptEditorModal
        open={scriptModalOpen}
        onClose={()=>setScriptModalOpen(false)}
        elementName={selectedEl?.name}
        initialCode={selectedId ? elementScripts[selectedId] : undefined}
        onSave={(code)=>{ if (selectedId) setElementScripts(p=>({...p,[selectedId]:code})); }}
      />

      <VectorDrawModal
        open={vectorModalOpen}
        onClose={()=>setVectorModalOpen(false)}
        onPublish={(svg, name)=>{
          const newEl: CanvasElement = {
            id:`e2d-${Date.now()}`, name, type:'svgRaw',
            x:80, y:80, w:200, h:160, locked:false, visible:true,
            svgRaw: svg.replace(/^<svg[^>]*>|<\/svg>$/g,''),
            svgViewBox: (svg.match(/viewBox="([^"]+)"/)?.[1]) || `0 0 200 160`,
          } as CanvasElement;
          setElements(prev=>[...prev, newEl]);
          setVectorModalOpen(false);
          showToast('已发布为图元','success');
        }}
      />

      <CodeDrivenShapeModal
        open={codeShapeModalOpen}
        onClose={()=>setCodeShapeModalOpen(false)}
        onRegister={(svg, name, script)=>{
          const newEl: CanvasElement = {
            id:`e2d-${Date.now()}`, name, type:'svgRaw',
            x:80, y:80, w:160, h:160, locked:false, visible:true,
            svgRaw: svg.replace(/^<svg[^>]*>|<\/svg>$/g,''),
            svgViewBox: (svg.match(/viewBox="([^"]+)"/)?.[1]) || `0 0 160 160`,
            script,
          } as CanvasElement;
          setElements(prev=>[...prev, newEl]);
          showToast('已注册为组件','success');
        }}
      />

      {/* Interaction Relation Graph Modal */}
      {showRelationGraph && (
        <InteractionRelationGraph
          relations={interactionRelations}
          elements={elements.map(el => ({ id: el.id, name: el.name, type: el.type }))}
          onClose={() => setShowRelationGraph(false)}
        />
      )}
    </div>
  );
}

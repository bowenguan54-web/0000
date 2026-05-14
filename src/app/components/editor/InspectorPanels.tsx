import { useState } from 'react';
import {
  MousePointer2, Lock, Unlock, Eye, EyeOff,
  Proportions, ArrowLeftRight, ArrowUpDown, Maximize,
  FlipHorizontal2, FlipVertical2,
  AlignLeft, AlignHorizontalJustifyCenter, AlignRight,
  ArrowUpToLine, AlignVerticalJustifyCenter, ArrowDownToLine,
  Image as ImageIcon, Shapes, Sparkles, Settings,
  PanelTop, Layers2, FileCode2, Plus, Trash2,
  Database, Globe2, Wifi, Code2, FileBox,
  ChevronDown, RotateCw, Check, Upload, Download, X, Link, Crop, Zap,
} from 'lucide-react';
import type { CanvasElement, ScriptItem, RightTab } from './editorTypes';
import { SCRIPT_EVENT_TYPES, parseFunctionNames } from './editorTypes';
import { UnitInput, NumStepper, Toggle, RowField, SliderField, Field } from './CanvasElements';
import { InteractionEditor } from './InteractionEditor';
import { DynamicDataPanel } from '../DynamicDataPanel';
import { ImageWithFallback } from '../figma/ImageWithFallback';

// ── Layer Row ─────────────────────────────────────────────────
export function LayerRow({
  el, selected, isDragOver, onSelect, onToggleLock, onToggleVisible, onRename,
  onDragStart, onDragOver, onDrop, onDragEnd,
}: {
  el: CanvasElement; selected: boolean; isDragOver: boolean;
  onSelect: () => void; onToggleLock: () => void; onToggleVisible: () => void;
  onRename: (n: string) => void;
  onDragStart: () => void; onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void; onDragEnd: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(el.name);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onClick={onSelect}
      className={`group flex items-center gap-1.5 mx-1.5 px-2 py-1.5 rounded text-xs cursor-pointer transition-all
        ${selected ? 'bg-[#1677ff]/20 text-[#4a9eff]' : 'text-[#c8dcf8] hover:bg-[#1677ff]/8'}
        ${isDragOver ? 'border-t border-[#1677ff]' : ''}`}
    >
      <div className="w-3 flex items-center justify-center text-[#4a6a96]">
        <MousePointer2 className="w-2.5 h-2.5" />
      </div>
      {editing ? (
        <input
          autoFocus
          value={val}
          onChange={e => setVal(e.target.value)}
          onBlur={() => { onRename(val); setEditing(false); }}
          onKeyDown={e => e.key === 'Enter' && (onRename(val), setEditing(false))}
          className="flex-1 px-1 bg-[#03142d] border border-[#1677ff] rounded text-xs outline-none"
        />
      ) : (
        <span className="flex-1 truncate" onDoubleClick={(e) => { e.stopPropagation(); setEditing(true); }}>{el.name}</span>
      )}
      <button onClick={(e) => { e.stopPropagation(); onToggleLock(); }} className="opacity-60 hover:opacity-100 hover:text-[#4a9eff]">
        {el.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
      </button>
      <button onClick={(e) => { e.stopPropagation(); onToggleVisible(); }} className="opacity-60 hover:opacity-100 hover:text-[#4a9eff]">
        {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
      </button>
    </div>
  );
}

// ── Canvas Inspector ──────────────────────────────────────────
type FitMode = 'contain' | 'fill-x' | 'fill-y' | 'fill';

const FIT_MODES: { key: FitMode; icon: React.ReactNode; label: string }[] = [
  { key: 'contain', icon: <Proportions className="w-4 h-4" />, label: '自适应比例展示' },
  { key: 'fill-x', icon: <ArrowLeftRight className="w-4 h-4" />, label: 'X轴铺满，Y轴自适应滚动' },
  { key: 'fill-y', icon: <ArrowUpDown className="w-4 h-4" />, label: 'Y轴铺满，X轴自适应滚动' },
  { key: 'fill', icon: <Maximize className="w-4 h-4" />, label: '填充所有视图' },
];

export function CanvasInspector({
  w, h, setW, setH, bg, setBg, bgImage, setBgImage, onUpload,
}: {
  w: number; h: number; setW: (n: number) => void; setH: (n: number) => void;
  bg: string; setBg: (c: string) => void;
  bgImage: string | null; setBgImage: (s: string | null) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const [fitMode, setFitMode] = useState<FitMode>('contain');

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="p-4 border-b border-[#1a3a6e]">
        <div className="text-xs text-[#4a6a96] mb-3 tracking-wider">页面画布尺寸</div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="宽度">
            <input type="number" value={w} onChange={e => setW(Number(e.target.value))}
              className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
          </Field>
          <Field label="高度">
            <input type="number" value={h} onChange={e => setH(Number(e.target.value))}
              className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
          </Field>
        </div>
      </div>

      <div className="p-4">
        <div className="text-xs text-[#4a6a96] mb-3 tracking-wider">背景设置</div>
        <div className="flex items-center gap-2 mb-3">
          <input
            type="color"
            value={bg.startsWith('#') ? bg : '#232324'}
            onChange={e => { setBg(e.target.value); setBgImage(null); }}
            className="w-8 h-8 rounded border border-[#1a3a6e] bg-transparent cursor-pointer"
          />
          <input
            value={bg}
            onChange={e => setBg(e.target.value)}
            className="flex-1 px-2 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none"
          />
        </div>

        <label className="block mb-2">
          <input type="file" accept="image/*" className="hidden" onChange={onUpload} />
          <div className="px-3 py-2.5 rounded text-xs text-center text-[#4a9eff] bg-[#1677ff]/10 border border-dashed border-[#1677ff]/40 hover:bg-[#1677ff]/20 cursor-pointer transition-all flex items-center justify-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            点击上传背景图片
          </div>
        </label>

        {bgImage && (
          <div className="relative rounded overflow-hidden border border-[#1a3a6e] mb-2">
            <ImageWithFallback src={bgImage} alt="背景" className="w-full h-20 object-cover" />
            <button
              onClick={() => setBgImage(null)}
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#a8071a]/80 flex items-center justify-center hover:bg-[#a8071a] transition-all"
            >
              <X className="w-3 h-3 text-white" />
            </button>
            <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/50 text-[9px] text-[#8ba8c8]">当前背景图片</div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => setBgImage(null)}
            className="flex-1 h-7 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#ff4d4f] hover:text-[#ff4d4f] transition-all"
          >清除背景</button>
        </div>
      </div>

      <div className="p-4">
        <div className="text-xs text-[#4a6a96] mb-3 tracking-wider">适配方式</div>
        <div className="grid grid-cols-4 gap-1.5">
          {FIT_MODES.map(m => (
            <button
              key={m.key}
              title={m.label}
              onClick={() => setFitMode(m.key)}
              className={`h-9 rounded flex items-center justify-center border transition-all
                ${fitMode === m.key
                  ? 'border-[#1677ff] bg-[#1677ff]/15 text-[#4a9eff]'
                  : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/60 hover:text-[#c8dcf8]'
                }`}
            >
              {m.icon}
            </button>
          ))}
        </div>
        <div className="mt-2 px-1 text-[10px] text-[#4a6a96] text-center leading-tight">
          {FIT_MODES.find(m => m.key === fitMode)?.label}
        </div>
      </div>
    </div>
  );
}

// ── Element Inspector ─────────────────────────────────────────
export function ElementInspector({
  el, tab, setTab, onUpdate, onAlign, onDelete, canvasW, canvasH, onOpenScript, boundScript,
  elementEventBindings, onSetElementEventBinding,
  allElements, allElementScripts,
  scriptItems = [], onAddScript, onUpdateScript, onDeleteScript,
}: {
  el: CanvasElement; tab: RightTab; setTab: (t: RightTab) => void;
  onUpdate: (patch: Partial<CanvasElement>) => void;
  onAlign: (m: 'h-center' | 'v-center' | 'left' | 'right' | 'top' | 'bottom') => void;
  onDelete: () => void;
  canvasW: number; canvasH: number;
  onOpenScript?: (scriptId?: string) => void;
  boundScript?: string;
  elementEventBindings?: Record<string, string>;
  onSetElementEventBinding?: (evKey: string, fnName: string) => void;
  allElements?: Array<{ id: string; name: string }>;
  allElementScripts?: Record<string, string>;
  scriptItems?: ScriptItem[];
  onAddScript?: (category: 'data' | 'custom') => void;
  onUpdateScript?: (id: string, patch: Partial<ScriptItem>) => void;
  onDeleteScript?: (id: string) => void;
}) {
  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex border-b border-[#1a3a6e] shrink-0">
        {([
          { key: 'custom', label: '样式' },
          { key: 'data', label: '数据' },
          { key: 'event', label: '事件' },
          { key: 'script', label: '脚本' },
          { key: 'animation', label: '动画' },
        ] as const).map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 h-10 text-xs transition-all relative
              ${tab === t.key ? 'text-[#4a9eff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
          >
            {t.label}
            {tab === t.key && <div className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#1677ff]" />}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {tab === 'custom' && (
          el.subtype
            ? <SubtypeStylePanel el={el} onUpdate={onUpdate} />
            : <CustomTabContent el={el} onUpdate={onUpdate} onAlign={onAlign} />
        )}
        {tab === 'animation' && <AnimationTabContent />}
        {tab === 'data' && <DataTabContent el={el} />}
        {tab === 'event' && (
          <EventTabContent
            el={el}
            boundScript={boundScript}
            eventBindings={elementEventBindings ?? {}}
            onSetEventBinding={onSetElementEventBinding ?? (() => {})}
            allElements={allElements}
            allElementScripts={allElementScripts}
          />
        )}
        {tab === 'script' && (
          <ScriptTabContent
            scriptItems={scriptItems}
            onOpenScript={onOpenScript}
            onAddScript={onAddScript}
            onUpdateScript={onUpdateScript}
            onDeleteScript={onDeleteScript}
          />
        )}
      </div>
    </div>
  );
}

// ── CustomTabContent ──────────────────────────────────────────
type SubTab = 'graphic' | 'shape' | 'filter' | 'advanced';

function CustomTabContent({ el, onUpdate, onAlign }: {
  el: CanvasElement;
  onUpdate: (patch: Partial<CanvasElement>) => void;
  onAlign: (m: 'h-center' | 'v-center' | 'left' | 'right' | 'top' | 'bottom') => void;
}) {
  const [sub, setSub] = useState<SubTab>('graphic');
  const nameLen = (el.name || '').length;

  return (
    <div>
      <div className="p-3 space-y-3 border-b border-[#1a3a6e]">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0">组件 ID</span>
          <span className="text-[11px] text-[#8ba8c8] truncate">{el.id}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0">名称</span>
          <div className="relative flex-1">
            <input
              value={el.name}
              maxLength={20}
              onChange={e => onUpdate({ name: e.target.value })}
              className="w-full px-2 pr-12 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{nameLen} / 20</span>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0 pt-1">基础</span>
          <div className="flex-1 space-y-1.5">
            <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-1.5 items-center">
              <UnitInput v={el.x} unit="X" on={n => onUpdate({ x: n })} />
              <UnitInput v={el.y} unit="Y" on={n => onUpdate({ y: n })} />
              <button title="水平翻转" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center"><FlipHorizontal2 className="w-3.5 h-3.5" /></button>
              <button title="垂直翻转" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center"><FlipVertical2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-1.5 items-center">
              <UnitInput v={el.w} unit="W" on={n => onUpdate({ w: n })} />
              <UnitInput v={el.h} unit="H" on={n => onUpdate({ h: n })} />
              <UnitInput v={el.rotation || 0} unit="°" on={n => onUpdate({ rotation: n })} wide />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0">对齐</span>
          <div className="flex-1 grid grid-cols-6 gap-1">
            {[
              { m: 'left' as const, icon: AlignLeft },
              { m: 'h-center' as const, icon: AlignHorizontalJustifyCenter },
              { m: 'right' as const, icon: AlignRight },
              { m: 'top' as const, icon: ArrowUpToLine },
              { m: 'v-center' as const, icon: AlignVerticalJustifyCenter },
              { m: 'bottom' as const, icon: ArrowDownToLine },
            ].map(b => {
              const I = b.icon;
              return (
                <button key={b.m} onClick={() => onAlign(b.m)}
                  className="h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center transition-all">
                  <I className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex">
        <div className="w-10 shrink-0 border-r border-[#1a3a6e] bg-[#03142d]/50">
          {([
            { k: 'graphic' as const, label: '图形', icon: ImageIcon },
            { k: 'shape' as const, label: '形状', icon: Shapes },
            { k: 'filter' as const, label: '滤镜', icon: Sparkles },
            { k: 'advanced' as const, label: '高级', icon: Settings },
          ]).map(t => {
            const I = t.icon;
            const active = sub === t.k;
            return (
              <button
                key={t.k}
                onClick={() => setSub(t.k)}
                className={`relative w-full py-3 flex flex-col items-center gap-1 transition-all
                  ${active ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
              >
                {active && <div className="absolute left-0 top-2 bottom-2 w-0.5 bg-[#1677ff] rounded-r" />}
                <I className="w-3.5 h-3.5" />
                <span className="text-[10px] [writing-mode:vertical-rl] tracking-widest">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 p-3 min-w-0">
          {sub === 'graphic' && <GraphicSub el={el} onUpdate={onUpdate} />}
          {sub === 'shape' && <ShapeSub el={el} onUpdate={onUpdate} />}
          {sub === 'filter' && <FilterSub />}
          {sub === 'advanced' && <AdvancedSub />}
        </div>
      </div>
    </div>
  );
}

// ── GraphicSub ────────────────────────────────────────────────
function GraphicSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [borderEnabled, setBorderEnabled] = useState(false);
  const [rippleEnabled, setRippleEnabled] = useState(false);
  const [radius, setRadius] = useState(0);

  if (el.type === 'modal') return <ModalGraphicSub el={el} onUpdate={onUpdate} />;
  if (el.type === 'tabs') return <TabsGraphicSub el={el} onUpdate={onUpdate} />;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1 text-xs text-[#c8dcf8]">
        <span>属性</span>
        <ChevronDown className="w-3 h-3 text-[#4a6a96]" />
      </div>
      <RowField label="路径">
        <input defaultValue="https://goviewpro.tos-cn-beijing.volces.com/charts-icons/icon.svg"
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
      </RowField>
      <RowField label="填充">
        <div>
          <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
            <option>自适应</option><option>填充</option><option>拉伸</option><option>平铺</option>
          </select>
          <div className="text-[10px] text-[#4a6a96] mt-0.5">类型</div>
        </div>
      </RowField>
      <RowField label="边框">
        <div className="flex items-center gap-2">
          <Toggle on={borderEnabled} onChange={setBorderEnabled} />
          <span className="text-[11px] text-[#c8dcf8]">展开圆角</span>
          <div className="ml-auto flex items-center">
            <NumStepper v={radius} on={setRadius} />
          </div>
        </div>
        <div className="text-[10px] text-[#4a6a96] mt-0.5 text-right">圆角</div>
      </RowField>
      <RowField label="波纹">
        <div className="flex items-center gap-2">
          <button className="px-3 h-7 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] hover:border-[#1677ff]">设置波纹</button>
          <span className="text-[11px] text-[#c8dcf8] ml-auto">启用</span>
          <Toggle on={rippleEnabled} onChange={setRippleEnabled} />
        </div>
      </RowField>
      <RowField label="背景">
        <div className="flex items-center gap-2">
          <input type="color" value={el.bg.startsWith('#') ? el.bg : '#0a1f3e'} onChange={e => onUpdate({ bg: e.target.value })} className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={el.bg} onChange={e => onUpdate({ bg: e.target.value })} className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
    </div>
  );
}

// ── Subtype Style Panel ───────────────────────────────────────
type StyleField =
  | { type: 'text'; key: string; label: string; placeholder?: string }
  | { type: 'textarea'; key: string; label: string; placeholder?: string }
  | { type: 'number'; key: string; label: string; unit?: string; min?: number; max?: number; step?: number }
  | { type: 'color'; key: string; label: string }
  | { type: 'select'; key: string; label: string; options: { label: string; value: string }[] }
  | { type: 'switch'; key: string; label: string };

interface StyleGroup { label: string; fields: StyleField[] }

function getStyleGroupsForSubtype(subtype: string): StyleGroup[] {
  const fontGroup: StyleField[] = [
    { type: 'text', key: 'fontFamily', label: '字体', placeholder: '默认' },
    { type: 'number', key: 'fontSize', label: '字号', unit: 'px' },
    { type: 'select', key: 'fontWeight', label: '字重', options: [
      { label: '常规', value: '400' }, { label: '中等', value: '500' },
      { label: '加粗', value: '700' },
    ]},
    { type: 'color', key: 'color', label: '颜色' },
    { type: 'select', key: 'textAlign', label: '对齐', options: [
      { label: '左', value: 'left' }, { label: '中', value: 'center' }, { label: '右', value: 'right' },
    ]},
    { type: 'number', key: 'lineHeight', label: '行高', unit: 'px' },
    { type: 'number', key: 'letterSpacing', label: '字间距', unit: 'px' },
    { type: 'text', key: 'textShadow', label: '阴影', placeholder: '0 0 4px #000' },
  ];
  const bgGroup: StyleField[] = [
    { type: 'color', key: 'backgroundColor', label: '背景色' },
  ];
  const borderGroup: StyleField[] = [
    { type: 'number', key: 'borderWidth', label: '边框粗细', unit: 'px' },
    { type: 'color', key: 'borderColor', label: '边框颜色' },
    { type: 'number', key: 'borderRadius', label: '圆角', unit: 'px' },
  ];
  const sizeGroup: StyleField[] = [
    { type: 'number', key: 'width', label: '宽度', unit: 'px' },
    { type: 'number', key: 'height', label: '高度', unit: 'px' },
    { type: 'number', key: 'paddingX', label: '横向内边距', unit: 'px' },
    { type: 'number', key: 'paddingY', label: '纵向内边距', unit: 'px' },
  ];

  switch (subtype) {
    case 'plain-text':
      return [
        { label: '内容', fields: [{ type: 'textarea', key: 'content', label: '文字内容' }] },
        { label: '文字', fields: fontGroup },
      ];
    case 'gradient-text':
      return [
        { label: '内容', fields: [{ type: 'textarea', key: 'content', label: '文字内容' }] },
        { label: '文字', fields: fontGroup },
        { label: '渐变', fields: [
          { type: 'number', key: 'gradientAngle', label: '角度', unit: '°', min: 0, max: 360 },
          { type: 'color', key: 'gradientFrom', label: '起始色' },
          { type: 'color', key: 'gradientTo', label: '结束色' },
        ]},
      ];
    case 'marquee-text':
      return [
        { label: '内容', fields: [{ type: 'textarea', key: 'content', label: '文字内容' }] },
        { label: '文字', fields: fontGroup },
        { label: '滚动', fields: [
          { type: 'select', key: 'marqueeDir', label: '方向', options: [
            { label: '从右到左', value: 'rtl' }, { label: '从左到右', value: 'ltr' },
          ]},
          { type: 'number', key: 'marqueeSpeed', label: '速度', unit: 'px/s' },
          { type: 'switch', key: 'marqueeLoop', label: '循环' },
          { type: 'number', key: 'marqueeInterval', label: '间隔', unit: 'ms' },
        ]},
      ];
    case 'info-combo':
      return [
        { label: '布局', fields: [
          { type: 'select', key: 'comboLayout', label: '布局', options: [
            { label: '上下', value: 'vertical' }, { label: '左右', value: 'horizontal' },
          ]},
          { type: 'text', key: 'comboIcon', label: '图标' },
        ]},
        { label: '标题', fields: fontGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'carousel-list':
      return [
        { label: '数据', fields: [{ type: 'textarea', key: 'listData', label: '数据 (JSON)' }] },
        { label: '项样式', fields: [...fontGroup, ...bgGroup] },
        { label: '滚动', fields: [
          { type: 'select', key: 'carouselDir', label: '方向', options: [
            { label: '上', value: 'up' }, { label: '下', value: 'down' },
            { label: '左', value: 'left' }, { label: '右', value: 'right' },
          ]},
          { type: 'number', key: 'carouselSpeed', label: '速度', unit: 'px/s' },
          { type: 'number', key: 'visibleCount', label: '可见行数' },
          { type: 'switch', key: 'showIndicator', label: '指示器' },
        ]},
      ];
    case 'basic-list':
      return [
        { label: '数据', fields: [{ type: 'textarea', key: 'listData', label: '数据 (JSON)' }] },
        { label: '项样式', fields: [...fontGroup, ...bgGroup] },
        { label: '其他', fields: [
          { type: 'switch', key: 'showDivider', label: '分隔线' },
          { type: 'switch', key: 'showIndex', label: '显示序号' },
          { type: 'switch', key: 'scrollable', label: '可滚动' },
        ]},
      ];
    case 'input-text': case 'input-number': case 'input-date':
    case 'input-time': case 'input-daterange':
      return [
        { label: '基础', fields: [
          { type: 'text', key: 'placeholder', label: '占位符' },
          { type: 'text', key: 'defaultValue', label: '默认值' },
          { type: 'switch', key: 'disabled', label: '禁用' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'select-dropdown': case 'select-radio': case 'select-checkbox':
    case 'select-switch':
      return [
        { label: '选项', fields: [
          { type: 'textarea', key: 'options', label: '选项 (JSON)' },
          { type: 'text', key: 'defaultValue', label: '默认值' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'select-slider':
      return [
        { label: '基础', fields: [
          { type: 'number', key: 'sliderMin', label: '最小值' },
          { type: 'number', key: 'sliderMax', label: '最大值' },
          { type: 'number', key: 'sliderStep', label: '步长' },
          { type: 'number', key: 'defaultValue', label: '默认值' },
        ]},
        { label: '颜色', fields: [
          { type: 'color', key: 'sliderTrack', label: '轨道' },
          { type: 'color', key: 'sliderActive', label: '已选' },
          { type: 'color', key: 'sliderThumb', label: '滑块' },
        ]},
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'trigger-tabs': case 'trigger-button':
      return [
        { label: '内容', fields: [{ type: 'text', key: 'content', label: '文本' }] },
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '激活态', fields: [
          { type: 'color', key: 'activeBg', label: '激活背景' },
          { type: 'color', key: 'activeColor', label: '激活文字' },
        ]},
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'trigger-pager':
      return [
        { label: '基础', fields: [
          { type: 'number', key: 'pageTotal', label: '总数' },
          { type: 'number', key: 'pageSize', label: '每页', unit: '条' },
          { type: 'switch', key: 'showJumper', label: '跳转' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
      ];
    case 'display-label':
      return [
        { label: '内容', fields: [{ type: 'text', key: 'content', label: '文本' }] },
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
      ];
    case 'display-flipper':
      return [
        { label: '基础', fields: [
          { type: 'text', key: 'flipperValue', label: '数值' },
          { type: 'number', key: 'flipperDigits', label: '位数' },
          { type: 'number', key: 'flipperDuration', label: '动画', unit: 'ms' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
      ];
    case 'display-progress':
      return [
        { label: '基础', fields: [
          { type: 'number', key: 'progressValue', label: '进度', unit: '%', min: 0, max: 100 },
          { type: 'select', key: 'progressShape', label: '形状', options: [
            { label: '线性', value: 'line' }, { label: '环形', value: 'circle' },
          ]},
        ]},
        { label: '颜色', fields: [
          { type: 'color', key: 'progressTrack', label: '轨道' },
          { type: 'color', key: 'progressActive', label: '进度' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    default:
      return [
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
  }
}

function SubtypeStylePanel({ el, onUpdate }: {
  el: CanvasElement;
  onUpdate: (patch: Partial<CanvasElement>) => void;
}) {
  const groups = getStyleGroupsForSubtype(el.subtype || '');
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    groups.forEach((g, i) => { m[g.label] = i < 2; });
    return m;
  });
  const props = el.styleProps || {};
  const setVal = (key: string, value: any) => {
    onUpdate({ styleProps: { ...props, [key]: value } });
  };

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between text-[12px] text-[#7d8da6] px-1">
        <span>组件类型</span>
        <span className="text-[#cfe0ff]">{el.subtype}</span>
      </div>
      {groups.map((g) => {
        const open = openMap[g.label];
        return (
          <div key={g.label} className="rounded-md border border-[#1a3a6e] bg-[#0a1830]">
            <button
              type="button"
              className="w-full flex items-center justify-between px-3 py-2 text-[12px] text-[#cfe0ff]"
              onClick={() => setOpenMap((m) => ({ ...m, [g.label]: !open }))}
            >
              <span>{g.label}</span>
              <span className="text-[#7d8da6]">{open ? '−' : '+'}</span>
            </button>
            {open && (
              <div className="px-3 pb-3 space-y-2">
                {g.fields.map((f) => (
                  <StyleFieldRow key={f.key} field={f} value={props[f.key]} onChange={(v) => setVal(f.key, v)} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function StyleFieldRow({ field, value, onChange }: {
  field: StyleField; value: any; onChange: (v: any) => void;
}) {
  const labelEl = <div className="text-[11px] text-[#7d8da6] w-20 shrink-0">{field.label}</div>;
  const inputBase = "flex-1 bg-[#03142d] border border-[#1a3a6e] rounded px-2 py-1 text-[12px] text-[#cfe0ff] outline-none focus:border-[#4a9eff]";

  if (field.type === 'text') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <input className={inputBase} value={value ?? ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  if (field.type === 'textarea') {
    return (
      <div className="space-y-1">
        <div className="text-[11px] text-[#7d8da6]">{field.label}</div>
        <textarea className={inputBase + ' min-h-[60px] resize-y'} value={value ?? ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  if (field.type === 'number') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <div className="flex-1 flex items-center gap-1">
          <input type="number" className={inputBase} value={value ?? ''} min={field.min} max={field.max} step={field.step}
            onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
          {field.unit && <span className="text-[11px] text-[#7d8da6]">{field.unit}</span>}
        </div>
      </div>
    );
  }
  if (field.type === 'color') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <div className="flex-1 flex items-center gap-2">
          <input type="color" className="w-8 h-7 rounded border border-[#1a3a6e] bg-[#03142d] cursor-pointer"
            value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} />
          <input className={inputBase} value={value ?? ''} placeholder="#000000"
            onChange={(e) => onChange(e.target.value)} />
        </div>
      </div>
    );
  }
  if (field.type === 'select') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <select className={inputBase} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">请选择</option>
          {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
    );
  }
  if (field.type === 'switch') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <button type="button" onClick={() => onChange(!value)}
          className={`w-9 h-5 rounded-full transition-colors ${value ? 'bg-[#4a9eff]' : 'bg-[#1a3a6e]'} relative`}>
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${value ? 'left-4' : 'left-0.5'}`} />
        </button>
      </div>
    );
  }
  return null;
}

// ── ScriptTabContent ──────────────────────────────────────────
export function ScriptTabContent({
  scriptItems, onOpenScript, onAddScript, onUpdateScript, onDeleteScript,
}: {
  scriptItems: ScriptItem[];
  onOpenScript?: (scriptId?: string) => void;
  onAddScript?: (category: 'data' | 'custom') => void;
  onUpdateScript?: (id: string, patch: Partial<ScriptItem>) => void;
  onDeleteScript?: (id: string) => void;
}) {
  const renderSection = (category: 'data' | 'custom', title: string, accent: string) => {
    const items = scriptItems.filter(s => s.category === category);
    return (
      <div className="px-3 py-3 border-b border-[#1a3a6e]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-1 h-3 rounded-sm" style={{ background: accent }} />
            <span className="text-xs text-[#c8dcf8]">{title}</span>
            <span className="text-[10px] text-[#4a6a96]">({items.length})</span>
          </div>
          <button
            onClick={() => onAddScript?.(category)}
            className="flex items-center gap-1 px-2 h-6 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/40 hover:bg-[#1677ff]/10">
            <Plus className="w-3 h-3" />新增
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-5 space-y-2 rounded border border-dashed border-[#1a3a6e]">
            <div className="w-10 h-10 rounded-full bg-[#1677ff]/10 border border-[#1677ff]/30 flex items-center justify-center">
              <FileCode2 className="w-5 h-5 text-[#4a9eff]" />
            </div>
            <div className="text-[10px] text-[#4a6a96]">通过 JavaScript 自定义{title === '数据脚本' ? '数据处理' : '交互'}逻辑</div>
            <button
              onClick={() => onAddScript?.(category)}
              className="flex items-center gap-1.5 px-3 h-7 rounded text-[11px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90 shadow shadow-[#1677ff]/30">
              <FileCode2 className="w-3 h-3" />编写脚本
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            {items.map((s, idx) => (
              <div key={s.id} className="rounded bg-[#071629] border border-[#1a3a6e] px-2 py-1.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={s.enabled}
                    onChange={e => onUpdateScript?.(s.id, { enabled: e.target.checked })}
                    className="w-3 h-3 accent-[#1677ff]"
                  />
                  <span className="text-[10px] text-[#4a6a96]">脚本{idx + 1}</span>
                  <input
                    value={s.name}
                    onChange={e => onUpdateScript?.(s.id, { name: e.target.value })}
                    className="flex-1 min-w-0 px-1.5 h-6 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
                  />
                  <button title="编辑代码" onClick={() => onOpenScript?.(s.id)}
                    className="p-1 rounded text-[#4a9eff] hover:bg-[#1677ff]/15">
                    <FileCode2 className="w-3 h-3" />
                  </button>
                  <button title="删除" onClick={() => onDeleteScript?.(s.id)}
                    className="p-1 rounded text-[#ef4444] hover:bg-[#ef4444]/10">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                {s.code ? (
                  <div className="text-[10px] text-[#a5e075]">● 已编写 ({s.code.split('\n').length} 行)</div>
                ) : (
                  <div className="text-[10px] text-[#4a6a96]">○ 未编写代码</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const enabledCount = scriptItems.filter(s => s.enabled).length;
  return (
    <div className="flex flex-col">
      {renderSection('data', '数据脚本', '#22c55e')}
      {renderSection('custom', '自定义脚本', '#a855f7')}
      {scriptItems.length > 0 && (
        <div className="px-3 py-2 text-[10px] text-[#4a6a96] flex items-center justify-between">
          <span>共 {scriptItems.length} 个脚本</span>
          <span>已启用 <span className="text-[#a5e075]">{enabledCount}</span></span>
        </div>
      )}
    </div>
  );
}

// ── ModalGraphicSub ───────────────────────────────────────────
function ModalGraphicSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [showMask, setShowMask] = useState(true);
  const [closable, setClosable] = useState(true);
  const [maskClose, setMaskClose] = useState(true);
  const [position, setPosition] = useState('居中');
  const [animType, setAnimType] = useState('缩放淡入');
  const [titleBg, setTitleBg] = useState('#0d1f3c');
  const [headerColor, setHeaderColor] = useState('#a855f7');
  const [radius, setRadius] = useState(8);
  const [paddingH, setPaddingH] = useState(16);
  const [paddingV, setPaddingV] = useState(12);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 pb-2 border-b border-[#1a3a6e]">
        <PanelTop className="w-3.5 h-3.5 text-[#a855f7]" />
        <span className="text-xs text-[#c8dcf8]">弹窗配置</span>
      </div>
      <div className="text-[11px] text-[#4a6a96] mb-1">外观</div>
      <RowField label="背景色">
        <div className="flex items-center gap-2">
          <input type="color" value={el.bg.startsWith('#') ? el.bg : '#0d1f3c'}
            onChange={e => onUpdate({ bg: e.target.value })}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={el.bg} onChange={e => onUpdate({ bg: e.target.value })}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="标题栏色">
        <div className="flex items-center gap-2">
          <input type="color" value={titleBg} onChange={e => setTitleBg(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={titleBg} onChange={e => setTitleBg(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="主题色">
        <div className="flex items-center gap-2">
          <input type="color" value={headerColor} onChange={e => setHeaderColor(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <span className="text-[11px] text-[#8ba8c8]">边框/按钮颜色</span>
        </div>
      </RowField>
      <RowField label="圆角">
        <div className="flex items-center gap-2">
          <input type="range" min={0} max={24} value={radius} onChange={e => setRadius(Number(e.target.value))}
            className="flex-1 accent-[#a855f7]" />
          <span className="text-[11px] text-[#8ba8c8] w-6 text-right">{radius}</span>
        </div>
      </RowField>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">水平内边距</div>
          <NumStepper v={paddingH} on={setPaddingH} />
        </div>
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">垂直内边距</div>
          <NumStepper v={paddingV} on={setPaddingV} />
        </div>
      </div>
      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">行为</div>
      <RowField label="遮罩">
        <Toggle on={showMask} onChange={setShowMask} />
      </RowField>
      <RowField label="可关闭">
        <Toggle on={closable} onChange={setClosable} />
      </RowField>
      <RowField label="点遮罩关">
        <Toggle on={maskClose} onChange={setMaskClose} />
      </RowField>
      <RowField label="弹出位置">
        <select value={position} onChange={e => setPosition(e.target.value)}
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          {['居中','左上','右上','左下','右下'].map(p => <option key={p}>{p}</option>)}
        </select>
      </RowField>
      <RowField label="打开动画">
        <select value={animType} onChange={e => setAnimType(e.target.value)}
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          {['缩放淡入','从上滑入','从下滑入','渐显'].map(a => <option key={a}>{a}</option>)}
        </select>
      </RowField>
    </div>
  );
}

// ── TabsGraphicSub ────────────────────────────────────────────
function TabsGraphicSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [tabCount, setTabCount] = useState(3);
  const [tabPos, setTabPos] = useState('顶部');
  const [tabStyle, setTabStyle] = useState('线条');
  const [activeColor, setActiveColor] = useState('#06b6d4');
  const [inactiveColor, setInactiveColor] = useState('#8ba8c8');
  const [tabBg, setTabBg] = useState('#0a1f3e');
  const [tabH, setTabH] = useState(36);
  const [animated, setAnimated] = useState(true);
  const [lazyLoad, setLazyLoad] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 pb-2 border-b border-[#1a3a6e]">
        <Layers2 className="w-3.5 h-3.5 text-[#06b6d4]" />
        <span className="text-xs text-[#c8dcf8]">Tab 标签页配置</span>
      </div>
      <div className="text-[11px] text-[#4a6a96] mb-1">标签设置</div>
      <RowField label="标签数量">
        <div className="flex items-center gap-2">
          <input type="range" min={1} max={8} value={tabCount} onChange={e => setTabCount(Number(e.target.value))}
            className="flex-1 accent-[#06b6d4]" />
          <span className="text-[11px] text-[#8ba8c8] w-4 text-right">{tabCount}</span>
        </div>
      </RowField>
      <RowField label="标签位置">
        <div className="grid grid-cols-4 gap-1">
          {['顶部', '底部', '左侧', '右侧'].map(p => (
            <button key={p} onClick={() => setTabPos(p)}
              className={`h-6 text-[10px] rounded border transition-all ${tabPos === p ? 'border-[#06b6d4] text-[#06b6d4] bg-[#06b6d4]/10' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#06b6d4]/50'}`}>
              {p}
            </button>
          ))}
        </div>
      </RowField>
      <RowField label="标签样式">
        <div className="grid grid-cols-3 gap-1">
          {['线条', '胶囊', '卡片'].map(s => (
            <button key={s} onClick={() => setTabStyle(s)}
              className={`h-6 text-[10px] rounded border transition-all ${tabStyle === s ? 'border-[#06b6d4] text-[#06b6d4] bg-[#06b6d4]/10' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#06b6d4]/50'}`}>
              {s}
            </button>
          ))}
        </div>
      </RowField>
      <RowField label="标签栏高">
        <div className="flex items-center gap-2">
          <input type="range" min={24} max={56} value={tabH} onChange={e => setTabH(Number(e.target.value))}
            className="flex-1 accent-[#06b6d4]" />
          <span className="text-[11px] text-[#8ba8c8] w-6 text-right">{tabH}</span>
        </div>
      </RowField>
      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">颜色</div>
      <RowField label="激活色">
        <div className="flex items-center gap-2">
          <input type="color" value={activeColor} onChange={e => setActiveColor(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={activeColor} onChange={e => setActiveColor(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="非激活色">
        <div className="flex items-center gap-2">
          <input type="color" value={inactiveColor} onChange={e => setInactiveColor(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={inactiveColor} onChange={e => setInactiveColor(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="标签栏背景">
        <div className="flex items-center gap-2">
          <input type="color" value={tabBg} onChange={e => setTabBg(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={tabBg} onChange={e => setTabBg(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="内容区背景">
        <div className="flex items-center gap-2">
          <input type="color" value={el.bg.startsWith('#') ? el.bg : '#071629'}
            onChange={e => onUpdate({ bg: e.target.value })}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={el.bg} onChange={e => onUpdate({ bg: e.target.value })}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">行为</div>
      <RowField label="切换动画">
        <div className="flex items-center gap-2">
          <Toggle on={animated} onChange={setAnimated} />
          <span className="text-[11px] text-[#c8dcf8]">启用过渡</span>
        </div>
      </RowField>
      <RowField label="懒加载">
        <div className="flex items-center gap-2">
          <Toggle on={lazyLoad} onChange={setLazyLoad} />
          <span className="text-[11px] text-[#c8dcf8]">延迟渲染</span>
        </div>
      </RowField>
      <div className="pt-2 border-t border-[#1a3a6e]">
        <div className="text-[10px] text-[#4a6a96] mb-2">标签名称</div>
        <div className="space-y-1">
          {Array.from({ length: tabCount }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-[10px] text-[#4a6a96] w-8 shrink-0">Tab{i + 1}</span>
              <input defaultValue={`选项卡${i + 1}`}
                className="flex-1 px-2 h-6 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#06b6d4]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── ShapeSub ──────────────────────────────────────────────────
function ShapeSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [rotX, setRotX] = useState(0);
  const [rotY, setRotY] = useState(0);
  const [skewX, setSkewX] = useState(0);
  const [skewY, setSkewY] = useState(0);
  const [scaleX, setScaleX] = useState(1);
  const [scaleY, setScaleY] = useState(1);
  const [scaleLink, setScaleLink] = useState(true);
  const [crop, setCrop] = useState(false);

  const onScaleX = (v: number) => { setScaleX(v); if (scaleLink) setScaleY(v); };
  const onScaleY = (v: number) => { setScaleY(v); if (scaleLink) setScaleX(v); };

  return (
    <div className="space-y-4">
      <div>
        <div className="text-[11px] text-[#4a6a96] mb-2">旋转°</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <SliderField label="Z轴(平面)-旋转" min={-180} max={180} v={el.rotation || 0} on={n => onUpdate({ rotation: n })} />
          <SliderField label="X轴-旋转" min={-180} max={180} v={rotX} on={setRotX} />
          <SliderField label="Y轴-旋转" min={-180} max={180} v={rotY} on={setRotY} />
        </div>
      </div>
      <div>
        <div className="text-[11px] text-[#4a6a96] mb-2">倾斜°</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <SliderField label="X轴-倾斜" min={-90} max={90} v={skewX} on={setSkewX} />
          <SliderField label="Y轴-倾斜" min={-90} max={90} v={skewY} on={setSkewY} />
        </div>
      </div>
      <div>
        <div className="text-[11px] text-[#4a6a96] mb-2 flex items-center gap-2">
          <span>缩放</span>
          <button onClick={() => setScaleLink(v => !v)}
            className={`ml-auto w-5 h-5 rounded flex items-center justify-center border ${scaleLink ? 'border-[#1677ff] bg-[#1677ff]/20 text-[#4a9eff]' : 'border-[#1a3a6e] text-[#8ba8c8]'}`}>
            <Link className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <SliderField label="X轴-缩放" min={0} max={3} step={0.1} v={scaleX} on={onScaleX} />
          <SliderField label="Y轴-缩放" min={0} max={3} step={0.1} v={scaleY} on={onScaleY} />
        </div>
      </div>
      <div className="flex items-center gap-2 pt-2 border-t border-[#1a3a6e]">
        <Crop className="w-3.5 h-3.5 text-[#4a9eff]" />
        <span className="text-[11px] text-[#c8dcf8]">启用裁切</span>
        <Toggle on={crop} onChange={setCrop} />
      </div>
    </div>
  );
}

// ── FilterSub ─────────────────────────────────────────────────
function FilterSub() {
  const [filters, setFilters] = useState({ blur: 0, brightness: 100, contrast: 100, saturate: 100, hueRotate: 0, opacity: 100 });
  const items: { k: keyof typeof filters; label: string; min: number; max: number; unit: string }[] = [
    { k: 'opacity', label: '透明度', min: 0, max: 100, unit: '%' },
    { k: 'blur', label: '模糊', min: 0, max: 20, unit: 'px' },
    { k: 'brightness', label: '亮度', min: 0, max: 200, unit: '%' },
    { k: 'contrast', label: '对比度', min: 0, max: 200, unit: '%' },
    { k: 'saturate', label: '饱和度', min: 0, max: 200, unit: '%' },
    { k: 'hueRotate', label: '色相', min: 0, max: 360, unit: '°' },
  ];
  return (
    <div className="space-y-3">
      {items.map(it => (
        <div key={it.k}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-[#8ba8c8]">{it.label}</span>
            <span className="text-[10px] text-[#4a6a96]">{filters[it.k]}{it.unit}</span>
          </div>
          <input type="range" min={it.min} max={it.max} value={filters[it.k]}
            onChange={e => setFilters(f => ({ ...f, [it.k]: Number(e.target.value) }))}
            className="w-full accent-[#1677ff]" />
        </div>
      ))}
      <button className="w-full h-7 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">重置滤镜</button>
    </div>
  );
}

// ── AdvancedSub ───────────────────────────────────────────────
function AdvancedSub() {
  const [thru, setThru] = useState(false);
  const [hover, setHover] = useState(false);
  return (
    <div className="space-y-3">
      <RowField label="事件穿透">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#c8dcf8]">启用</span>
          <Toggle on={thru} onChange={setThru} />
        </div>
        <div className="text-[10px] text-[#4a6a96] mt-1">事件将穿透到下方图层的组件，【远程页面】除外</div>
      </RowField>
      <RowField label="容器超出">
        <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          <option>请选择</option><option>隐藏(hidden)</option><option>显示(visible)</option><option>滚动(scroll)</option><option>自动(auto)</option>
        </select>
        <div className="text-[10px] text-[#4a6a96] mt-0.5">滚动条处理（默认不处理）</div>
      </RowField>
      <RowField label="悬浮样式">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#c8dcf8]">启用</span>
          <Toggle on={hover} onChange={setHover} />
        </div>
        <div className="text-[10px] text-[#4a6a96] mt-1">鼠标悬停变成小手</div>
      </RowField>
      <RowField label="配置编辑">
        <button className="w-full h-8 rounded text-xs text-white bg-gradient-to-r from-[#1677ff] to-[#06b6d4] hover:opacity-90">点击编辑配置</button>
      </RowField>
      <RowField label="样式编辑">
        <button className="w-full h-8 rounded text-xs text-white bg-gradient-to-r from-[#a855f7] to-[#ec4899] hover:opacity-90">点击编辑样式</button>
      </RowField>
    </div>
  );
}

// ── AnimationTabContent ───────────────────────────────────────
export function AnimationTabContent() {
  const [enabled, setEnabled] = useState(false);
  const [loop, setLoop] = useState(true);
  const [group, setGroup] = useState<'common' | 'emphasis' | 'enter' | 'exit' | 'special'>('common');
  const [selected, setSelected] = useState('渐隐渐显');

  const groups: Record<typeof group, string[]> = {
    common: ['渐隐渐显', '缩小放大', '放大缩小', '顺时针旋转', '逆时针旋转', '回旋转', '上下浮动', '左右浮动'],
    emphasis: ['闪烁', '心跳', '抖动', '摇摆', '橡皮筋', '果冻'],
    enter: ['左侧滑入', '右侧滑入', '顶部滑入', '底部滑入', '淡入', '弹入'],
    exit: ['左侧滑出', '右侧滑出', '顶部滑出', '底部滑出', '淡出', '弹出'],
    special: ['翻转', '镜头拉近', '撕裂', '波纹', '闪光'],
  };

  return (
    <div className="flex flex-col">
      <div className="p-3 flex items-center gap-2 border-b border-[#1a3a6e]">
        <span className="text-xs text-[#c8dcf8]">启用动画</span>
        <Toggle on={enabled} onChange={setEnabled} />
      </div>
      <div className="p-3 space-y-3">
        <div className="px-3 py-2 rounded border border-[#1677ff] text-[#4a9eff] text-xs bg-[#1677ff]/10">{selected}</div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">循环播放</span>
          <Toggle on={loop} onChange={setLoop} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">动画曲线</span>
          <select className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
            <option>慢快慢</option><option>线性</option><option>缓入</option><option>缓出</option><option>缓入缓出</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">交替方向</span>
          <select className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
            <option>默认</option><option>反向</option><option>交替</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">动画时长</span>
          <div className="flex-1 relative">
            <input type="number" defaultValue={2} className="w-full px-2 pr-8 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">秒</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">动画延迟</span>
          <div className="flex-1 relative">
            <input type="number" defaultValue={0} className="w-full px-2 pr-8 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">秒</span>
          </div>
        </div>
      </div>
      <div className="px-3 flex border-b border-[#1a3a6e]">
        {([
          { k: 'common', l: '常用' },
          { k: 'emphasis', l: '强调' },
          { k: 'enter', l: '移入' },
          { k: 'exit', l: '退出' },
          { k: 'special', l: '特殊' },
        ] as const).map(t => (
          <button key={t.k} onClick={() => setGroup(t.k)}
            className={`flex-1 h-8 text-[11px] relative ${group === t.k ? 'text-[#4a9eff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
            {t.l}
            {group === t.k && <div className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#1677ff] rounded-full" />}
          </button>
        ))}
      </div>
      <div className="p-3 grid grid-cols-3 gap-2">
        {groups[group].map(name => (
          <button
            key={name}
            onClick={() => setSelected(name)}
            className={`h-8 rounded text-[11px] transition-all border ${selected === name
              ? 'border-[#1677ff] text-[#4a9eff] bg-[#1677ff]/10'
              : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/50 hover:text-[#c8dcf8]'}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="p-3 flex items-center gap-2 border-t border-[#1a3a6e]">
        <button className="flex-1 h-8 rounded text-xs text-white bg-[#1677ff] hover:bg-[#1677ff]/90">添加动画</button>
        <button className="flex-1 h-8 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">重置选择</button>
      </div>
      <div className="px-3 pb-3 text-[10px] text-[#4a6a96]">注意：有些动画效果相互冲突，无法同时设置。</div>
    </div>
  );
}

// ── DataTabContent ────────────────────────────────────────────
export function DataTabContent({ el }: { el: CanvasElement }) {
  const [src, setSrc] = useState<'static' | 'dynamic' | 'public'>('static');

  return (
    <div className="flex flex-col">
      <div className="px-3 pt-3 flex gap-1">
        {([
          { k: 'static', l: '静态数据', icon: Database },
          { k: 'dynamic', l: '动态接口', icon: Globe2 },
          { k: 'public', l: '公共接口', icon: Wifi },
        ] as const).map(t => {
          const I = t.icon;
          return (
            <button key={t.k} onClick={() => setSrc(t.k)}
              className={`flex-1 h-7 rounded text-[11px] flex items-center justify-center gap-1 transition-all ${src === t.k
                ? 'bg-[#1677ff] text-white'
                : 'bg-[#03142d] border border-[#1a3a6e] text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
              <I className="w-3 h-3" />{t.l}
            </button>
          );
        })}
      </div>
      {src === 'dynamic' && (
        <div className="p-3"><DynamicDataPanel componentName={el.name} /></div>
      )}
      {src === 'static' && <StaticDataPanel el={el} />}
      {src === 'public' && (
        <div className="p-3 space-y-2">
          {['天气接口', '股票接口', '汇率接口', '地理位置', '随机数据'].map(n => (
            <div key={n} className="flex items-center justify-between px-3 py-2 rounded border border-[#1a3a6e] bg-[#03142d] hover:border-[#1677ff]">
              <span className="text-xs text-[#c8dcf8]">{n}</span>
              <button className="text-[10px] text-[#4a9eff]">使用</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── StaticDataPanel ───────────────────────────────────────────
const DEFAULT_STATIC_JSON = `{
  "dimensions": [
    "product",
    "data1",
    "data2"
  ],
  "source": [
    {
      "product": "Mon",
      "data1": 120,
      "data2": 130
    },
    {
      "product": "Tue",
      "data1": 200,
      "data2": 130
    },
    {
      "product": "Wed",
      "data1": 150,
      "data2": 312
    },
    {
      "product": "Thu",
      "data1": 80,
      "data2": 268
    }
  ]
}`;

interface MapRow { src: string; map: string; status: 'category' | 'success'; checked?: boolean; }

function StaticDataPanel({ el }: { el: CanvasElement }) {
  const [rows, setRows] = useState<MapRow[]>([
    { src: 'product', map: 'product', status: 'category' },
    { src: 'data1', map: 'data1', status: 'success', checked: true },
    { src: 'data2', map: 'data2', status: 'success', checked: true },
  ]);
  const [json, setJson] = useState(DEFAULT_STATIC_JSON);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState(json);
  const [parseError, setParseError] = useState<string | null>(null);

  const updateMap = (idx: number, value: string) =>
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, map: value } : r)));
  const toggleChecked = (idx: number) =>
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, checked: !r.checked } : r)));

  const openEditor = () => { setDraft(json); setParseError(null); setEditorOpen(true); };
  const saveEditor = () => {
    try { JSON.parse(draft); setJson(draft); setEditorOpen(false); }
    catch (err: any) { setParseError(err.message || 'JSON 解析失败'); }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => { setJson(String(reader.result || '')); };
    reader.readAsText(f);
    e.target.value = '';
  };
  const handleDownload = () => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${el.name || 'static-data'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = json.split('\n');

  return (
    <div className="p-3 space-y-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-[#22c55e]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />数据映射
          </div>
          <button title="刷新" className="text-[#8ba8c8] hover:text-[#4a9eff]"><RotateCw className="w-3 h-3" /></button>
        </div>
        <div className="rounded border border-[#1a3a6e] bg-[#03142d] overflow-hidden">
          <div className="grid grid-cols-[1fr_1fr_auto] px-3 py-2 text-[10px] text-[#4a6a96] border-b border-[#1a3a6e] bg-[#0a1f3e]">
            <span>源字段</span><span>映射</span><span className="pl-2">状态&过滤</span>
          </div>
          {rows.map((r, i) => (
            <div key={r.src} className="grid grid-cols-[1fr_1fr_auto] px-3 py-2 items-center gap-2 border-b border-[#1a3a6e]/60 last:border-b-0">
              <span className="text-[11px] text-[#c8dcf8]">{r.src}</span>
              <input
                value={r.map}
                onChange={e => updateMap(i, e.target.value)}
                className="px-2 h-6 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
              />
              <div className="flex items-center gap-1.5 pl-2 text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
                {r.status === 'category' ? (
                  <span className="text-[#c8dcf8]">图表分类</span>
                ) : (
                  <button onClick={() => toggleChecked(i)} className="flex items-center gap-1 text-[#22c55e]">
                    <span className={`w-3 h-3 rounded-sm flex items-center justify-center border ${r.checked ? 'bg-[#22c55e] border-[#22c55e]' : 'border-[#4a6a96]'}`}>
                      {r.checked && <Check className="w-2.5 h-2.5 text-white" />}
                    </span>
                    成功
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] text-[#22c55e]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />数据内容
        </div>
        <div className="flex items-center gap-2">
          <button onClick={openEditor}
            className="flex-1 h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1">
            <Code2 className="w-3 h-3" />编辑
          </button>
          <label className="flex-1">
            <input type="file" accept=".json,.txt" className="hidden" onChange={handleImport} />
            <div className="h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1 cursor-pointer">
              <Upload className="w-3 h-3" />导入
            </div>
          </label>
          <button onClick={handleDownload}
            className="flex-1 h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1">
            <Download className="w-3 h-3" />下载
          </button>
          <button title="说明" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center">
            <span className="text-[12px]">?</span>
          </button>
        </div>
        <div className="rounded border border-[#1a3a6e] bg-[#03142d] overflow-hidden">
          <div className="flex font-mono text-[11px] leading-[18px] max-h-[260px] overflow-auto scrollbar-thin">
            <div className="shrink-0 px-2 py-2 text-right text-[#4a6a96] select-none border-r border-[#1a3a6e] bg-[#0a1f3e]/60">
              {lines.map((_, i) => <div key={i}>{i + 1}</div>)}
            </div>
            <pre className="flex-1 px-2 py-2 text-[#c8dcf8] whitespace-pre">{lines.map((l, i) => (
              <div key={i}>{highlightJsonLine(l)}</div>
            ))}</pre>
          </div>
        </div>
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[420] flex items-center justify-center bg-black/60" onClick={() => setEditorOpen(false)}>
          <div className="w-[640px] max-h-[88vh] flex flex-col rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>
                组件数据在线编辑 — {el.name}
              </span>
              <button onClick={() => setEditorOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              <textarea
                value={draft}
                onChange={e => { setDraft(e.target.value); if (parseError) setParseError(null); }}
                spellCheck={false}
                className="w-full h-[420px] px-3 py-2.5 rounded font-mono text-[12px] bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] outline-none resize-none focus:border-[#1677ff] whitespace-pre"
              />
              {parseError && (
                <div className="mt-2 px-2.5 py-1.5 rounded text-[11px] text-[#ff4d4f] bg-[#ff4d4f]/10 border border-[#ff4d4f]/40">{parseError}</div>
              )}
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-t border-[#1a3a6e]">
              <div className="flex items-center gap-3 text-[11px] text-[#8ba8c8]">
                <span className="px-1.5 py-0.5 rounded bg-[#1a3a6e] text-[#c8dcf8]">shift + alt + f</span>
                <span>1. 格式化代码</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setEditorOpen(false)} className="px-4 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
                <button onClick={saveEditor} className="px-4 h-7 rounded text-[11px] text-white bg-[#1677ff] hover:bg-[#0958d9]">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function highlightJsonLine(line: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|(\b-?\d+(?:\.\d+)?\b)|(\btrue|false|null\b)|([\[\]\{\},])/g;
  let last = 0; let m: RegExpExecArray | null; let key = 0;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) parts.push(line.slice(last, m.index));
    if (m[1]) {
      const isKey = !!m[2];
      parts.push(<span key={key++} style={{ color: isKey ? '#7dd3fc' : '#a5d6a7' }}>{m[1]}</span>);
      if (m[2]) parts.push(<span key={key++} style={{ color: '#c8dcf8' }}>{m[2]}</span>);
    } else if (m[3]) {
      parts.push(<span key={key++} style={{ color: '#fbbf24' }}>{m[3]}</span>);
    } else if (m[4]) {
      parts.push(<span key={key++} style={{ color: '#c084fc' }}>{m[4]}</span>);
    } else if (m[5]) {
      parts.push(<span key={key++} style={{ color: '#94a3b8' }}>{m[5]}</span>);
    }
    last = re.lastIndex;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts.length ? parts : line || '\u00A0';
}

// ── HotkeyCaptureInput ────────────────────────────────────────
function HotkeyCaptureInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [capturing, setCapturing] = useState(false);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!capturing) return;
    e.preventDefault();
    e.stopPropagation();
    const k = e.key;
    if (k === 'Control' || k === 'Shift' || k === 'Alt' || k === 'Meta') return;
    const parts: string[] = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    if (e.metaKey) parts.push('Meta');
    parts.push(k.length === 1 ? k.toUpperCase() : k);
    onChange(parts.join('+'));
    setCapturing(false);
  };
  return (
    <input
      readOnly
      value={capturing ? '请按下按键...' : (value || '点击捕获按键')}
      onFocus={() => setCapturing(true)}
      onBlur={() => setCapturing(false)}
      onKeyDown={onKeyDown}
      className={`flex-1 text-[10px] px-2 py-1 rounded outline-none cursor-pointer
        ${capturing
          ? 'bg-[#1677ff]/20 border border-[#1677ff] text-[#4a9eff]'
          : 'bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] focus:border-[#1677ff]'}`}
    />
  );
}

// ── EventTabContent ───────────────────────────────────────────
export function EventTabContent({
  el,
  boundScript,
  eventBindings,
  onSetEventBinding,
  allElements,
  allElementScripts,
}: {
  el: CanvasElement;
  boundScript?: string;
  eventBindings: Record<string, string>;
  onSetEventBinding: (evKey: string, fnName: string) => void;
  allElements?: Array<{ id: string; name: string }>;
  allElementScripts?: Record<string, string>;
}) {
  const [sub, setSub] = useState<'interaction' | 'basic' | 'advanced'>('interaction');
  const scriptFunctions = parseFunctionNames(boundScript ?? '');
  const [editorOpen, setEditorOpen] = useState(false);
  const [events, setEvents] = useState<{ id: string; name: string }[]>([]);

  const baseCode = `// 单击
async click (mouseEvent, components) {
},

// 双击
async dblclick (mouseEvent, components) {
},

// 鼠标移入
async mouseenter (mouseEvent, components) {
},

// 鼠标移出
async mouseleave (mouseEvent, components) {
},`;

  const advCode = `// 渲染之后
async vnodeMounted (e, components, echarts, node_modules) {
},

// 渲染之前
async vnodeBeforeMount (e, components, echarts, node_modules) {
},`;

  return (
    <div className="flex">
      <div className="w-10 shrink-0 border-r border-[#1a3a6e] bg-[#03142d]/50">
        {([
          { k: 'interaction' as const, label: '交互' },
          { k: 'basic' as const, label: '基础事件' },
          { k: 'advanced' as const, label: '高级事件' },
        ]).map(t => {
          const active = sub === t.k;
          return (
            <button
              key={t.k}
              onClick={() => setSub(t.k)}
              className={`relative w-full py-3 flex flex-col items-center transition-all
                ${active ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
            >
              {active && <div className="absolute left-0 top-2 bottom-2 w-0.5 bg-[#1677ff] rounded-r" />}
              <span className="text-[10px] [writing-mode:vertical-rl] tracking-widest">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 p-3 min-w-0 space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[#1a3a6e]">
          <span className="text-[11px] text-[#4a6a96]">组件 ID：</span>
          <span className="text-[11px] text-[#c8dcf8] truncate">{el.id}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-[#c8dcf8]">
            {sub === 'interaction' && '交互事件配置'}
            {sub === 'basic' && '自定义基础事件配置'}
            {sub === 'advanced' && '自定义高级事件配置'}
          </span>
          <button
            onClick={() => setEditorOpen(true)}
            className="px-2 h-7 rounded text-xs text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10 hover:bg-[#1677ff]/20 flex items-center gap-1"
          >
            <Code2 className="w-3 h-3" />编辑
          </button>
        </div>

        {sub === 'interaction' && (
          events.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-[#4a6a96]">
              <FileBox className="w-14 h-14 mb-2 opacity-40" />
              <span className="text-xs">暂无数据</span>
            </div>
          ) : (
            <div className="space-y-2">
              {events.map(e => (
                <div key={e.id} className="px-3 py-2 rounded border border-[#1a3a6e] bg-[#03142d] text-xs text-[#c8dcf8]">{e.name}</div>
              ))}
            </div>
          )
        )}

        {sub === 'basic' && (
          <pre className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 text-[11px] leading-5 overflow-auto whitespace-pre-wrap break-words">
            {baseCode.split('\n').map((ln, i) => {
              const isComment = ln.trim().startsWith('//');
              const isAsync = ln.trim().startsWith('async');
              return (
                <div key={i} className={isComment ? 'text-[#06b6d4]' : isAsync ? 'text-[#a855f7]' : 'text-[#c8dcf8]'}>
                  {ln || '\u00A0'}
                </div>
              );
            })}
          </pre>
        )}

        {sub === 'advanced' && (
          <pre className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 text-[11px] leading-5 overflow-auto whitespace-pre-wrap break-words">
            {advCode.split('\n').map((ln, i) => {
              const isComment = ln.trim().startsWith('//');
              const isAsync = ln.trim().startsWith('async');
              return (
                <div key={i} className={isComment ? 'text-[#06b6d4]' : isAsync ? 'text-[#a855f7]' : 'text-[#c8dcf8]'}>
                  {ln || '\u00A0'}
                </div>
              );
            })}
          </pre>
        )}

        <div className="mt-3 pt-3 border-t border-[#1a3a6e] space-y-2">
          <div className="flex items-center gap-1.5 mb-1">
            <Code2 className="w-3 h-3 text-[#4a9eff]" />
            <span className="text-[10px] text-[#4a6a96] tracking-wider">绑定脚本函数</span>
          </div>
          {scriptFunctions.length === 0 ? (
            <div className="px-3 py-2 rounded bg-[#03142d] border border-[#1a3a6e] text-[10px] text-[#4a6a96]">
              请先在「脚本」tab 编写并保存函数后使用
            </div>
          ) : (
            <div className="space-y-3">
              {(['mouse', 'keyboard', 'other'] as const).map(group => {
                const items = SCRIPT_EVENT_TYPES.filter(ev => ev.kind === group);
                if (items.length === 0) return null;
                const groupLabel = group === 'mouse' ? '鼠标事件' : group === 'keyboard' ? '键盘事件' : '其他';
                return (
                  <div key={group} className="space-y-1.5">
                    <div className="text-[10px] text-[#4a9eff] tracking-wider">{groupLabel}</div>
                    {items.map(ev => {
                      const isKeyboard = ev.kind === 'keyboard';
                      const hotkey = eventBindings[`${ev.key}__hotkey`] ?? '';
                      const scope = eventBindings[`${ev.key}__scope`] ?? 'selected';
                      return (
                        <div key={ev.key} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-[#8ba8c8] w-24 shrink-0">{ev.label}</span>
                            <select
                              value={eventBindings[ev.key] ?? ''}
                              onChange={e => onSetEventBinding(ev.key, e.target.value)}
                              className="flex-1 bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]"
                            >
                              <option value="">-- 未绑定 --</option>
                              {scriptFunctions.map(fn => (
                                <option key={fn} value={fn}>{fn}</option>
                              ))}
                            </select>
                          </div>
                          {isKeyboard && eventBindings[ev.key] && (
                            <div className="flex items-center gap-2 pl-24">
                              <HotkeyCaptureInput
                                value={hotkey}
                                onChange={v => onSetEventBinding(`${ev.key}__hotkey`, v)}
                              />
                              <select
                                value={scope}
                                onChange={e => onSetEventBinding(`${ev.key}__scope`, e.target.value)}
                                className="bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]"
                                title="作用域"
                              >
                                <option value="global">全局</option>
                                <option value="selected">仅选中时</option>
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
          {SCRIPT_EVENT_TYPES.some(ev => eventBindings[ev.key]) && (
            <div className="flex flex-wrap gap-1 pt-1">
              {SCRIPT_EVENT_TYPES.filter(ev => eventBindings[ev.key]).map(ev => {
                const hk = eventBindings[`${ev.key}__hotkey`];
                return (
                  <span key={ev.key} className="px-1.5 py-0.5 rounded text-[9px] bg-[#1677ff]/15 text-[#4a9eff] border border-[#1677ff]/30">
                    {ev.label}{hk ? ` [${hk}]` : ''} → {eventBindings[ev.key]}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {editorOpen && (
        <InteractionEditor
          mode={sub}
          events={events}
          onChange={setEvents}
          onClose={() => setEditorOpen(false)}
          allElements={allElements}
          allElementScripts={allElementScripts}
          el={el}
        />
      )}
    </div>
  );
}

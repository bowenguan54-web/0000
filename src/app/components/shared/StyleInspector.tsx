import { useState } from 'react';
import {
  AlignLeft, AlignRight, AlignVerticalJustifyCenter, AlignHorizontalJustifyCenter,
  ArrowUpToLine, ArrowDownToLine, FlipHorizontal2, FlipVertical2,
  Image as ImageIcon, Shapes, Sparkles, Settings, ChevronDown,
  PanelTop, Layers2, Link, Crop,
} from 'lucide-react';

// ──────────────────────────────────────────────────────────────
// Shared Style Inspector — used by 孪生应用编辑器 (EditorPage)
// and 2D 编辑器 (Editor2DPage). Mirrors the canonical layout:
// fixed top (组件 ID / 名称 / 基础 / 对齐) + 4 sub-tabs (图形/形状/滤镜/高级).
// ──────────────────────────────────────────────────────────────

export type AlignMode = 'left' | 'h-center' | 'right' | 'top' | 'v-center' | 'bottom';

export interface InspectorElement {
  id: string;
  name: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  bg?: string;
}

type SubTab = 'graphic' | 'shape' | 'filter' | 'advanced';

export function StyleInspector<E extends InspectorElement>({
  el, onUpdate, onAlign,
}: {
  el: E;
  onUpdate: (patch: Partial<E>) => void;
  onAlign: (m: AlignMode) => void;
}) {
  const [sub, setSub] = useState<SubTab>('graphic');
  const nameLen = (el.name || '').length;

  return (
    <div>
      {/* Top fixed section: ID / 名称 / 基础 / 对齐 */}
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
              onChange={e => onUpdate({ name: e.target.value } as Partial<E>)}
              className="w-full px-2 pr-12 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{nameLen} / 20</span>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0 pt-1">基础</span>
          <div className="flex-1 space-y-1.5">
            <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-1.5 items-center">
              <UnitInput v={el.x} unit="X" on={n => onUpdate({ x: n } as Partial<E>)} />
              <UnitInput v={el.y} unit="Y" on={n => onUpdate({ y: n } as Partial<E>)} />
              <button title="水平翻转" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center"><FlipHorizontal2 className="w-3.5 h-3.5" /></button>
              <button title="垂直翻转" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center"><FlipVertical2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-1.5 items-center">
              <UnitInput v={el.w} unit="W" on={n => onUpdate({ w: n } as Partial<E>)} />
              <UnitInput v={el.h} unit="H" on={n => onUpdate({ h: n } as Partial<E>)} />
              <UnitInput v={el.rotation || 0} unit="°" on={n => onUpdate({ rotation: n } as Partial<E>)} wide />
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

      {/* Sub-tab area: vertical nav on left + content */}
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

// ── Sub panels ────────────────────────────────────────────────

function GraphicSub<E extends InspectorElement>({ el, onUpdate }: { el: E; onUpdate: (p: Partial<E>) => void }) {
  const [borderEnabled, setBorderEnabled] = useState(false);
  const [rippleEnabled, setRippleEnabled] = useState(false);
  const [radius, setRadius] = useState(0);

  if (el.type === 'modal') return <ModalGraphicSub el={el} onUpdate={onUpdate} />;
  if (el.type === 'tabs') return <TabsGraphicSub el={el} onUpdate={onUpdate} />;

  const bg = el.bg || '#0a1f3e';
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
          <input type="color" value={bg.startsWith('#') ? bg.slice(0, 7) : '#0a1f3e'} onChange={e => onUpdate({ bg: e.target.value } as Partial<E>)} className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={bg} onChange={e => onUpdate({ bg: e.target.value } as Partial<E>)} className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
    </div>
  );
}

function ModalGraphicSub<E extends InspectorElement>({ el, onUpdate }: { el: E; onUpdate: (p: Partial<E>) => void }) {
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
  const bg = el.bg || '#0d1f3c';
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 pb-2 border-b border-[#1a3a6e]">
        <PanelTop className="w-3.5 h-3.5 text-[#a855f7]" />
        <span className="text-xs text-[#c8dcf8]">弹窗配置</span>
      </div>
      <div className="text-[11px] text-[#4a6a96] mb-1">外观</div>
      <RowField label="背景色">
        <div className="flex items-center gap-2">
          <input type="color" value={bg.startsWith('#') ? bg.slice(0, 7) : '#0d1f3c'}
            onChange={e => onUpdate({ bg: e.target.value } as Partial<E>)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={bg} onChange={e => onUpdate({ bg: e.target.value } as Partial<E>)}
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
          <input type="number" value={paddingH} onChange={e => setPaddingH(Number(e.target.value))}
            className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">垂直内边距</div>
          <input type="number" value={paddingV} onChange={e => setPaddingV(Number(e.target.value))}
            className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </div>
      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">行为</div>
      <RowField label="遮罩层"><div className="flex items-center gap-2"><Toggle on={showMask} onChange={setShowMask} /><span className="text-[11px] text-[#c8dcf8]">显示遮罩</span></div></RowField>
      <RowField label="关闭按钮"><div className="flex items-center gap-2"><Toggle on={closable} onChange={setClosable} /><span className="text-[11px] text-[#c8dcf8]">显示关闭</span></div></RowField>
      <RowField label="点击遮罩"><div className="flex items-center gap-2"><Toggle on={maskClose} onChange={setMaskClose} /><span className="text-[11px] text-[#c8dcf8]">关闭弹窗</span></div></RowField>
      <RowField label="弹出位置">
        <select value={position} onChange={e => setPosition(e.target.value)}
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          <option>居中</option><option>顶部</option><option>底部</option><option>左侧</option><option>右侧</option>
        </select>
      </RowField>
      <RowField label="动画方式">
        <select value={animType} onChange={e => setAnimType(e.target.value)}
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          <option>缩放淡入</option><option>顶部滑入</option><option>底部滑入</option><option>左侧滑入</option><option>右侧滑入</option><option>淡入</option>
        </select>
      </RowField>
      <RowField label="全局样式">
        <div className="px-2 py-1.5 rounded bg-[#03142d] border border-[#1a3a6e] text-[11px] text-[#4a9eff]">.go-modal-box</div>
      </RowField>
    </div>
  );
}

function TabsGraphicSub<E extends InspectorElement>({ el, onUpdate }: { el: E; onUpdate: (p: Partial<E>) => void }) {
  const [tabCount, setTabCount] = useState(3);
  const [tabPos, setTabPos] = useState('顶部');
  const [tabStyle, setTabStyle] = useState('线条');
  const [activeColor, setActiveColor] = useState('#06b6d4');
  const [inactiveColor, setInactiveColor] = useState('#8ba8c8');
  const [tabBg, setTabBg] = useState('#0a1f3e');
  const [tabH, setTabH] = useState(36);
  const [animated, setAnimated] = useState(true);
  const [lazyLoad, setLazyLoad] = useState(false);
  const bg = el.bg || '#071629';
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
              className={`h-6 text-[10px] rounded border transition-all ${tabPos === p ? 'border-[#06b6d4] text-[#06b6d4] bg-[#06b6d4]/10' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#06b6d4]/50'}`}>{p}</button>
          ))}
        </div>
      </RowField>
      <RowField label="标签样式">
        <div className="grid grid-cols-3 gap-1">
          {['线条', '胶囊', '卡片'].map(s => (
            <button key={s} onClick={() => setTabStyle(s)}
              className={`h-6 text-[10px] rounded border transition-all ${tabStyle === s ? 'border-[#06b6d4] text-[#06b6d4] bg-[#06b6d4]/10' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#06b6d4]/50'}`}>{s}</button>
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
          <input type="color" value={activeColor} onChange={e => setActiveColor(e.target.value)} className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={activeColor} onChange={e => setActiveColor(e.target.value)} className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="非激活色">
        <div className="flex items-center gap-2">
          <input type="color" value={inactiveColor} onChange={e => setInactiveColor(e.target.value)} className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={inactiveColor} onChange={e => setInactiveColor(e.target.value)} className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="标签栏背景">
        <div className="flex items-center gap-2">
          <input type="color" value={tabBg} onChange={e => setTabBg(e.target.value)} className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={tabBg} onChange={e => setTabBg(e.target.value)} className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="内容区背景">
        <div className="flex items-center gap-2">
          <input type="color" value={bg.startsWith('#') ? bg.slice(0, 7) : '#071629'}
            onChange={e => onUpdate({ bg: e.target.value } as Partial<E>)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={bg} onChange={e => onUpdate({ bg: e.target.value } as Partial<E>)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">行为</div>
      <RowField label="切换动画"><div className="flex items-center gap-2"><Toggle on={animated} onChange={setAnimated} /><span className="text-[11px] text-[#c8dcf8]">启用过渡</span></div></RowField>
      <RowField label="懒加载"><div className="flex items-center gap-2"><Toggle on={lazyLoad} onChange={setLazyLoad} /><span className="text-[11px] text-[#c8dcf8]">延迟渲染</span></div></RowField>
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

function ShapeSub<E extends InspectorElement>({ el, onUpdate }: { el: E; onUpdate: (p: Partial<E>) => void }) {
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
          <SliderField label="Z轴(平面)-旋转" min={-180} max={180} v={el.rotation || 0} on={n => onUpdate({ rotation: n } as Partial<E>)} />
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

// ── Primitives ────────────────────────────────────────────────

function UnitInput({ v, unit, on, wide }: { v: number; unit: string; on: (n: number) => void; wide?: boolean }) {
  return (
    <div className="relative">
      <input type="number" value={v} onChange={e => on(Number(e.target.value))}
        className={`w-full px-2 ${wide ? 'pr-6' : 'pr-5'} h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]`} />
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{unit}</span>
    </div>
  );
}

function NumStepper({ v, on }: { v: number; on: (n: number) => void }) {
  return (
    <div className="flex items-center border border-[#1a3a6e] rounded h-7 bg-[#03142d]">
      <button onClick={() => on(Math.max(0, v - 1))} className="px-1.5 h-full text-[#8ba8c8] hover:text-[#4a9eff]">−</button>
      <input type="number" value={v} onChange={e => on(Number(e.target.value))}
        className="w-10 h-full bg-transparent text-xs text-center text-[#e8f4ff] outline-none" />
      <button onClick={() => on(v + 1)} className="px-1.5 h-full text-[#8ba8c8] hover:text-[#4a9eff]">+</button>
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)}
      className={`relative w-9 h-5 rounded-full transition-all ${on ? 'bg-[#1677ff]' : 'bg-[#1a3a6e]'}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${on ? 'left-4' : 'left-0.5'}`} />
    </button>
  );
}

function RowField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-[11px] text-[#4a6a96] w-12 shrink-0 pt-1.5">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function SliderField({ label, min, max, step, v, on }: { label: string; min: number; max: number; step?: number; v: number; on: (n: number) => void }) {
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

import { useRef, useState } from 'react';
import { addCustomComponent } from './customComponentStore';
import { RemoteComponentCreator } from './RemoteComponentCreator';
import { VectorDrawModal } from './editor2d/VectorDrawModal';
import { CodeDrivenShapeModal } from './editor2d/CodeDrivenShapeModal';
import {
  Search, Plus, Trash2, CheckSquare, Check, X, BarChart3, Info,
  Smile, Image as ImageIcon, Upload, FileCode2, BookOpen,
  Square, Type, MousePointerClick, Sparkles, Layers, FileBox,
  Triangle, Wind, GitBranch, Settings as SettingsIcon,
} from 'lucide-react';

type Tab = 'components' | 'glyphs' | 'materials';
type ComponentCat = 'chart' | 'info' | 'icon' | 'image' | 'other';
type GlyphCat = 'pump' | 'pipe' | 'valve' | 'vehicle' | 'shape' | 'other';
type MaterialCat = 'border' | 'title' | 'icon' | 'subtitle' | 'button' | 'decor' | 'bg' | 'other';

interface ItemCard { id: string; name: string; cat: string; url?: string; }

const COMP_CATS: { key: ComponentCat; label: string; icon: any }[] = [
  { key: 'chart', label: '图表', icon: BarChart3 },
  { key: 'info', label: '信息', icon: Info },
  { key: 'icon', label: '图标', icon: Smile },
  { key: 'image', label: '图片', icon: ImageIcon },
  { key: 'other', label: '其他', icon: Layers },
];

const GLYPH_CATS: { key: GlyphCat; label: string; icon: any }[] = [
  { key: 'pump',    label: '泵阀',  icon: Wind },
  { key: 'pipe',    label: '管道',  icon: GitBranch },
  { key: 'valve',   label: '阀门',  icon: SettingsIcon },
  { key: 'vehicle', label: '车辆',  icon: Triangle },
  { key: 'shape',   label: '图形',  icon: Square },
  { key: 'other',   label: '其他',  icon: Layers },
];

const MAT_CATS: { key: MaterialCat; label: string; icon: any }[] = [
  { key: 'border',   label: '边框',   icon: Square },
  { key: 'title',    label: '标题',   icon: Type },
  { key: 'icon',     label: '图标',   icon: Smile },
  { key: 'subtitle', label: '小标题', icon: Type },
  { key: 'button',   label: '按钮',   icon: MousePointerClick },
  { key: 'decor',    label: '装饰',   icon: Sparkles },
  { key: 'bg',       label: '纯背景', icon: ImageIcon },
  { key: 'other',    label: '其他',   icon: Layers },
];

const COMP_LIBS = [
  { key: '全部',       color: '' },
  { key: 'Element UI', color: '#42b983' },
  { key: 'Ant Design', color: '#1677ff' },
  { key: 'Bootstrap',  color: '#7952b3' },
] as const;

const LIB_FILTER_CATS: ComponentCat[] = ['info', 'icon', 'image', 'other'];

const seedItems = (cat: string, count: number, prefix: string): ItemCard[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${cat}-${i}`, name: `${prefix}-${String(i + 1).padStart(2, '0')}`, cat,
  }));

const initComponentItems: Record<ComponentCat, ItemCard[]> = {
  chart: seedItems('chart', 8, '图表组件'),
  info: seedItems('info', 6, '信息组件'),
  icon: seedItems('icon', 12, '图标组件'),
  image: seedItems('image', 6, '图片组件'),
  other: seedItems('other', 4, '其他组件'),
};

const initGlyphItems: Record<GlyphCat, ItemCard[]> = {
  pump:    seedItems('glyph-pump', 6, '泵图元'),
  pipe:    seedItems('glyph-pipe', 8, '管道图元'),
  valve:   seedItems('glyph-valve', 6, '阀门图元'),
  vehicle: seedItems('glyph-vehicle', 4, '车辆图元'),
  shape:   seedItems('glyph-shape', 8, '图形图元'),
  other:   seedItems('glyph-other', 4, '其他图元'),
};

const initMaterialItems: Record<MaterialCat, ItemCard[]> = {
  border:   seedItems('border', 8, '边框'),
  title:    seedItems('title', 6, '标题'),
  icon:     seedItems('icon', 10, '图标素材'),
  subtitle: seedItems('subtitle', 6, '小标题'),
  button:   seedItems('button', 6, '按钮'),
  decor:    seedItems('decor', 8, '装饰'),
  bg:       seedItems('bg', 4, '背景'),
  other:    seedItems('other', 4, '其他'),
};

interface Props {
  onToast: (text: string, type?: 'info' | 'success' | 'error') => void;
}

export function ResourceLibrary({ onToast }: Props) {
  const [tab, setTab] = useState<Tab>('components');
  const [compCat, setCompCat] = useState<ComponentCat>('chart');
  const [glyphCat, setGlyphCat] = useState<GlyphCat>('pump');
  const [matCat, setMatCat] = useState<MaterialCat>('border');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState<{ ids: string[]; single?: boolean } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importForm, setImportForm] = useState<{ name: string; version: string; desc: string; entry: string; file: File | null }>(
    { name: '', version: '1.0.0', desc: '', entry: 'index.js', file: null }
  );
  const [specOpen, setSpecOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState<{id:string;name:string}|null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [glyphAddMenuOpen, setGlyphAddMenuOpen] = useState(false);
  const [vectorOpen, setVectorOpen] = useState(false);
  const [codeShapeOpen, setCodeShapeOpen] = useState(false);

  const [componentItems, setComponentItems] = useState<Record<string, ItemCard[]>>(initComponentItems);
  const [glyphItems, setGlyphItems] = useState<Record<string, ItemCard[]>>(initGlyphItems);
  const [materialItems, setMaterialItems] = useState<Record<string, ItemCard[]>>(initMaterialItems);

  // Mutable per-tab category lists for full CRUD.
  const [compCats, setCompCats] = useState<{key:string;label:string;icon:any}[]>(COMP_CATS as any);
  const [glyphCatList, setGlyphCatList] = useState<{key:string;label:string;icon:any}[]>(GLYPH_CATS as any);
  const [matCatList, setMatCatList] = useState<{key:string;label:string;icon:any}[]>(MAT_CATS as any);
  const [catEditOpen, setCatEditOpen] = useState<{mode:'add'|'rename'; key?:string; value:string}|null>(null);
  const [pendingAddCat, setPendingAddCat] = useState<string | null>(null);
  const [libFilter, setLibFilter] = useState<'全部' | 'Element UI' | 'Ant Design' | 'Bootstrap'>('全部');

  const getItems = (): ItemCard[] => {
    if (tab === 'components') return componentItems[compCat];
    if (tab === 'glyphs') return glyphItems[glyphCat];
    return materialItems[matCat];
  };

  const items = getItems();
  const filtered = items.filter(it => it.name.toLowerCase().includes(search.toLowerCase()));
  const allSelected = filtered.length > 0 && filtered.every(it => selectedIds.has(it.id));

  const toggleSelect = (id: string) =>
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const handleSelectAll = () => {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(it => it.id)));
  };

  const performDelete = (ids: string[]) => {
    if (tab === 'components') {
      setComponentItems(prev => ({ ...prev, [compCat]: prev[compCat].filter(it => !ids.includes(it.id)) }));
    } else if (tab === 'glyphs') {
      setGlyphItems(prev => ({ ...prev, [glyphCat]: prev[glyphCat].filter(it => !ids.includes(it.id)) }));
    } else {
      setMaterialItems(prev => ({ ...prev, [matCat]: prev[matCat].filter(it => !ids.includes(it.id)) }));
    }
    setSelectedIds(new Set());
    onToast(`已删除 ${ids.length} 项`, 'success');
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) { onToast('请先选择要删除的项目', 'error'); return; }
    setConfirmOpen({ ids: Array.from(selectedIds) });
  };

  const handleSingleDelete = (id: string) => setConfirmOpen({ ids: [id], single: true });

  const handleRename = (id: string, name: string) => {
    setRenameVal(name);
    setRenameOpen({id, name});
  };

  const doRename = () => {
    if (!renameOpen || !renameVal.trim()) return;
    const newName = renameVal.trim();
    if (tab === 'glyphs') {
      setGlyphItems(prev => ({
        ...prev,
        [glyphCat]: prev[glyphCat].map(it => it.id === renameOpen.id ? { ...it, name: newName } : it),
      }));
    } else if (tab === 'materials') {
      setMaterialItems(prev => ({
        ...prev,
        [matCat]: prev[matCat].map(it => it.id === renameOpen.id ? { ...it, name: newName } : it),
      }));
    }
    setRenameOpen(null);
    onToast('重命名成功', 'success');
  };

  const handleAddImport = (label: string) => {
    onToast(`已模拟导入：${label}`, 'success');
    setAddOpen(false);
  };

  const handleImportSubmit = () => {
    const { name, file } = importForm;
    if (!name.trim()) { onToast('请填写组件名称', 'error'); return; }
    if (!file) { onToast('请上传组件包文件', 'error'); return; }
    if (!/\.(zip|tgz|tar\.gz|js)$/i.test(file.name)) {
      onToast('仅支持 .zip / .tgz / .js 格式', 'error'); return;
    }
    const meta = addCustomComponent({
      name: name.trim(),
      version: importForm.version || '1.0.0',
      desc: importForm.desc,
      entry: importForm.entry || 'index.js',
    });
    const newItem: ItemCard = { id: meta.id, name: meta.name, cat: 'chart' };
    setComponentItems(prev => ({ ...prev, chart: [newItem, ...prev.chart] }));
    onToast(`组件「${name.trim()}」已上架，可在编辑页拖拽使用`, 'success');
    setImportOpen(false);
    setImportForm({ name: '', version: '1.0.0', desc: '', entry: 'index.js', file: null });
  };

  // Glyph upload: only png/jpg/gif/svg
  const handleGlyphFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const allowed = /\.(png|jpg|jpeg|gif|svg|dxf)$/i;
    const valid = Array.from(files).filter(f => allowed.test(f.name));
    if (valid.length < files.length) {
      onToast('仅支持 png / jpg / gif / svg / dxf 格式', 'error');
    }
    if (valid.length === 0) return;
    const newItems: ItemCard[] = valid.map((f, i) => ({
      id: `g${Date.now()}-${i}`,
      name: f.name.replace(/\.[^/.]+$/, ''),
      cat: glyphCat,
      url: URL.createObjectURL(f),
    }));
    setGlyphItems(prev => ({ ...prev, [glyphCat]: [...newItems, ...prev[glyphCat]] }));
    onToast(`已上传 ${valid.length} 个图元`, 'success');
    setAddOpen(false);
    e.target.value = '';
  };

  const handleMaterialFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const newItems: ItemCard[] = Array.from(files).map((f, i) => ({
      id: `m${Date.now()}-${i}`, name: f.name, cat: matCat,
    }));
    setMaterialItems(prev => ({ ...prev, [matCat]: [...newItems, ...prev[matCat]] }));
    onToast(`已上传 ${files.length} 个素材`, 'success');
    setAddOpen(false);
    e.target.value = '';
  };

  const getCats = () => {
    if (tab === 'components') return compCats;
    if (tab === 'glyphs') return glyphCatList;
    return matCatList;
  };

  const getCurrentCat = () => {
    if (tab === 'components') return compCat;
    if (tab === 'glyphs') return glyphCat;
    return matCat;
  };

  const setCat = (k: string) => {
    setSelectedIds(new Set());
    setLibFilter('全部');
    if (tab === 'components') setCompCat(k as ComponentCat);
    else if (tab === 'glyphs') setGlyphCat(k as GlyphCat);
    else setMatCat(k as MaterialCat);
  };

  const cats = getCats();
  const currentCat = getCurrentCat();

  const addCategory = (label: string) => {
    const v = label.trim();
    if (!v) { onToast('分类名称不能为空', 'error'); return; }
    const key = `c${Date.now()}`;
    const entry = { key, label: v, icon: Layers };
    if (tab === 'components') {
      setCompCats(p => [...p, entry]);
      setComponentItems(p => ({ ...p, [key]: [] }));
      setCompCat(key as ComponentCat);
    } else if (tab === 'glyphs') {
      setGlyphCatList(p => [...p, entry]);
      setGlyphItems(p => ({ ...p, [key]: [] }));
      setGlyphCat(key as GlyphCat);
    } else {
      setMatCatList(p => [...p, entry]);
      setMaterialItems(p => ({ ...p, [key]: [] }));
      setMatCat(key as MaterialCat);
    }
    onToast(`已新增分类「${v}」`, 'success');
  };

  const renameCategory = (key: string, label: string) => {
    const v = label.trim();
    if (!v) { onToast('分类名称不能为空', 'error'); return; }
    if (tab === 'components') setCompCats(p => p.map(c => c.key === key ? { ...c, label: v } : c));
    else if (tab === 'glyphs') setGlyphCatList(p => p.map(c => c.key === key ? { ...c, label: v } : c));
    else setMatCatList(p => p.map(c => c.key === key ? { ...c, label: v } : c));
    onToast('分类已重命名', 'success');
  };

  const deleteCategory = (key: string) => {
    if (cats.length <= 1) { onToast('至少保留一个分类', 'error'); return; }
    const fallback = cats.find(c => c.key !== key)!.key;
    if (tab === 'components') {
      setCompCats(p => p.filter(c => c.key !== key));
      setComponentItems(p => { const n = { ...p }; delete n[key]; return n; });
      if (compCat === key) setCompCat(fallback as ComponentCat);
    } else if (tab === 'glyphs') {
      setGlyphCatList(p => p.filter(c => c.key !== key));
      setGlyphItems(p => { const n = { ...p }; delete n[key]; return n; });
      if (glyphCat === key) setGlyphCat(fallback as GlyphCat);
    } else {
      setMatCatList(p => p.filter(c => c.key !== key));
      setMaterialItems(p => { const n = { ...p }; delete n[key]; return n; });
      if (matCat === key) setMatCat(fallback as MaterialCat);
    }
    onToast('分类已删除', 'success');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#03142d]">
      {/* Tabs + Action Bar */}
      <div className="flex items-center justify-between px-6 shrink-0 bg-[#03142d] border-b border-[#1a3a6e]">
        <div className="flex items-center">
          {(['components', 'glyphs', 'materials'] as Tab[]).map(k => {
            const active = tab === k;
            const label = k === 'components' ? '组件' : k === 'glyphs' ? '图元' : '素材';
            return (
              <button
                key={k}
                onClick={() => { setTab(k); setSelectedIds(new Set()); }}
                className={`relative px-5 py-4 text-sm transition-colors
                  ${active ? 'text-[#4a9eff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
              >
                {label}
                {active && <div className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full bg-[#1677ff]" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 h-8 rounded bg-[#0a1f3e] border border-[#1a3a6e] focus-within:border-[#1677ff]">
            <Search className="w-3.5 h-3.5 text-[#4a6a96]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索"
              className="w-32 text-xs bg-transparent text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none"
            />
          </div>
          <button
            onClick={handleSelectAll}
            className={`flex items-center gap-1.5 px-3 h-8 rounded text-xs border transition-all
              ${allSelected
                ? 'border-[#1677ff] text-[#4a9eff] bg-[#1677ff]/10'
                : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#4a9eff] hover:text-[#4a9eff]'}`}
          >
            <CheckSquare className="w-3.5 h-3.5" /> 全选
          </button>
          <button
            onClick={handleBatchDelete}
            className="flex items-center gap-1.5 px-3 h-8 rounded text-xs border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#ff4d4f] hover:text-[#ff4d4f] hover:bg-[#ff4d4f]/5 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" /> 一键删除
          </button>
          {tab === 'components' && compCat === 'chart' ? (
            <>
              <button
                onClick={() => setCreatorOpen(true)}
                className="flex items-center gap-1.5 px-3 h-8 rounded text-xs text-white bg-[#a855f7] hover:bg-[#9333ea] transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> 新增
              </button>
              <button
                onClick={() => setImportOpen(true)}
                className="flex items-center gap-1.5 px-3 h-8 rounded text-xs text-white bg-[#1677ff] hover:bg-[#0958d9] transition-all"
              >
                <Upload className="w-3.5 h-3.5" /> 导入
              </button>
            </>
          ) : tab === 'glyphs' ? (
            <div className="relative">
              <button
                onClick={() => setGlyphAddMenuOpen(v => !v)}
                className="flex items-center gap-1.5 px-3 h-8 rounded text-xs text-white bg-[#1677ff] hover:bg-[#0958d9] transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> 新增图元
              </button>
              {glyphAddMenuOpen && (
                <div className="absolute right-0 z-30 mt-1 w-44 rounded border border-[#1a3a6e] bg-[#0d2347] shadow-lg overflow-hidden">
                  <button onClick={() => { setGlyphAddMenuOpen(false); setAddOpen(true); }}
                    className="w-full h-9 px-3 text-left text-xs text-[#c8dcf8] hover:bg-[#1677ff]/15">本地导入<span className="ml-2 text-[10px] text-[#4a6a96]">PNG/JPG/GIF/SVG/DXF</span></button>
                  <button onClick={() => { setGlyphAddMenuOpen(false); setVectorOpen(true); }}
                    className="w-full h-9 px-3 text-left text-xs text-[#c8dcf8] hover:bg-[#1677ff]/15">矢量图绘制</button>
                  <button onClick={() => { setGlyphAddMenuOpen(false); setCodeShapeOpen(true); }}
                    className="w-full h-9 px-3 text-left text-xs text-[#c8dcf8] hover:bg-[#1677ff]/15">代码驱动</button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-1.5 px-3 h-8 rounded text-xs text-white bg-[#1677ff] hover:bg-[#0958d9] transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> 新增
            </button>
          )}
        </div>
      </div>

      {/* Body: side cats + content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Categories rail */}
        <div className="w-[120px] shrink-0 bg-[#0a1830] border-r border-[#1a3a6e] py-3 overflow-y-auto scrollbar-thin">
          {cats.map(c => {
            const Icon = c.icon;
            const active = currentCat === c.key;
            return (
              <div key={c.key} className="relative group">
                <button
                  onClick={() => setCat(c.key)}
                  className={`relative w-full px-2 py-3 flex flex-col items-center gap-1.5 transition-all
                    ${active ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8] hover:bg-[#1677ff]/5'}`}
                >
                  {active && <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#1677ff]" />}
                  <Icon className="w-5 h-5" />
                  <span className="text-xs">{c.label}</span>
                </button>
                <div className="absolute right-1 top-1 hidden group-hover:flex gap-0.5">
                  <button
                    title="重命名分类"
                    onClick={() => setCatEditOpen({ mode: 'rename', key: c.key, value: c.label })}
                    className="w-5 h-5 rounded bg-[#0a1f3e] border border-[#1a3a6e] text-[#8ba8c8] hover:text-[#4a9eff] flex items-center justify-center text-[10px]">✎</button>
                  <button
                    title="删除分类"
                    onClick={() => { if (confirm(`确认删除分类「${c.label}」？该分类下的项目也会被删除。`)) deleteCategory(c.key); }}
                    className="w-5 h-5 rounded bg-[#0a1f3e] border border-[#1a3a6e] text-[#8ba8c8] hover:text-[#ef4444] flex items-center justify-center"><Trash2 className="w-3 h-3"/></button>
                </div>
              </div>
            );
          })}
          <button
            onClick={() => setCatEditOpen({ mode: 'add', value: '' })}
            className="w-full mt-2 px-2 py-3 flex flex-col items-center gap-1.5 text-[#8ba8c8] hover:text-[#4a9eff] border-t border-dashed border-[#1a3a6e]">
            <Plus className="w-5 h-5"/>
            <span className="text-xs">新增分类</span>
          </button>
        </div>

        {/* Cards content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Library filter bar — shown for components tab: info / icon / image / other */}
          {tab === 'components' && LIB_FILTER_CATS.includes(currentCat as ComponentCat) && (
            <div className="px-6 py-3 border-b border-[#1a3a6e] shrink-0 flex items-center gap-2">
              <span className="text-[11px] text-[#4a6a96] mr-1 shrink-0">组件库</span>
              <div className="flex items-center gap-2 flex-wrap">
                {COMP_LIBS.map(lib => (
                  <button
                    key={lib.key}
                    onClick={() => setLibFilter(lib.key as any)}
                    className={`px-3 h-7 rounded text-xs border transition-all flex items-center gap-1.5
                      ${libFilter === lib.key
                        ? 'text-white border-transparent shadow-sm'
                        : 'text-[#8ba8c8] border-[#1a3a6e] hover:border-[#2a5aae] hover:text-[#c8dcf8]'}`}
                    style={libFilter === lib.key && lib.color
                      ? { backgroundColor: lib.color, borderColor: lib.color }
                      : libFilter === lib.key
                        ? { backgroundColor: '#2a4a7e' }
                        : {}}
                  >
                    {lib.key !== '全部' && (
                      <span
                        className="w-2 h-2 rounded-full inline-block"
                        style={{ backgroundColor: libFilter === lib.key ? 'rgba(255,255,255,0.7)' : lib.color || '#4a6a96' }}
                      />
                    )}
                    {lib.key}
                  </button>
                ))}
                {libFilter !== '全部' && (
                  <span className="text-[10px] text-[#4a6a96] ml-1">
                    · 显示 {libFilter} 组件
                  </span>
                )}
              </div>
            </div>
          )}
          <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
          {filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-[#4a6a96] gap-3">
              <FileBox className="w-12 h-12 text-[#2a4a7e]" />
              <span className="text-sm">暂无内容</span>
              {tab === 'glyphs' && (
                <button onClick={() => setAddOpen(true)}
                  className="flex items-center gap-1.5 px-4 h-8 rounded text-xs text-white bg-[#1677ff] hover:bg-[#0958d9] transition-all mt-2">
                  <Upload className="w-3.5 h-3.5"/> 上传图元
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))' }}>
              {filtered.map((it, listIdx) => {
                const isSel = selectedIds.has(it.id);
                const itemIndex = parseInt(it.id.split('-').pop() || '0', 10);
                return (
                  <div
                    key={it.id}
                    onClick={() => toggleSelect(it.id)}
                    className={`group rounded-xl overflow-hidden cursor-pointer transition-all bg-[#0a1f3e] flex flex-col
                      ${isSel
                        ? 'border-2 border-[#1677ff] shadow-lg shadow-[#1677ff]/20'
                        : 'border border-[#1a3a6e] hover:border-[#2a5aae] hover:shadow-lg hover:shadow-[#1677ff]/10'}`}
                    style={{ width: '100%', maxWidth: 580 }}
                  >
                    {/* Thumbnail */}
                    <div className="relative bg-[#071629] flex items-center justify-center" style={{ height: 220 }}>
                      {tab === 'glyphs' && it.url ? (
                        <img src={it.url} alt={it.name} className="max-w-full max-h-full object-contain p-4" />
                      ) : (
                        <ItemThumb tab={tab} cat={currentCat} name={it.name} idx={itemIndex} />
                      )}
                      <div
                        onClick={e => { e.stopPropagation(); toggleSelect(it.id); }}
                        className={`absolute top-3 left-3 w-5 h-5 rounded flex items-center justify-center cursor-pointer transition-all
                          ${isSel
                            ? 'bg-[#1677ff] border-2 border-[#1677ff] opacity-100'
                            : 'bg-black/40 border-2 border-white/70 opacity-0 group-hover:opacity-100 hover:border-[#4a9eff]'}`}
                      >
                        {isSel && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </div>
                    {/* Footer */}
                    <div className="flex items-center justify-between px-4 py-3 border-t border-[#1a3a6e]">
                      <div className="text-sm text-[#d6eaff] truncate flex-1 mr-2">{it.name}</div>
                      <div className="flex items-center gap-1 shrink-0">
                        {(tab === 'glyphs' || tab === 'materials') && (
                          <button
                            onClick={e => { e.stopPropagation(); handleRename(it.id, it.name); }}
                            className="w-7 h-7 rounded flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all"
                            title="重命名"
                          >
                            <Type className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={e => { e.stopPropagation(); handleSingleDelete(it.id); }}
                          className="w-7 h-7 rounded flex items-center justify-center text-[#8ba8c8] hover:text-[#ff4d4f] hover:bg-[#ff4d4f]/10 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Confirm dialog */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60" onClick={() => setConfirmOpen(null)}>
          <div className="w-[400px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>确认删除</span>
              <button onClick={() => setConfirmOpen(null)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 text-sm text-[#c8dcf8]">
              确定要删除选中的 <span className="text-[#ff4d4f]">{confirmOpen.ids.length}</span> 项？此操作不可恢复。
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setConfirmOpen(null)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
              <button
                onClick={() => { performDelete(confirmOpen.ids); setConfirmOpen(null); }}
                className="px-4 h-8 rounded text-sm text-white bg-[#ff4d4f] hover:bg-[#cf1322]"
              >确认删除</button>
            </div>
          </div>
        </div>
      )}

      {/* Rename dialog */}
      {renameOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60" onClick={() => setRenameOpen(null)}>
          <div className="w-[380px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>重命名</span>
              <button onClick={() => setRenameOpen(null)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-4">
              <input
                value={renameVal}
                onChange={e => setRenameVal(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && doRename()}
                autoFocus
                className="w-full px-3 h-9 rounded bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] text-sm outline-none focus:border-[#1677ff]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setRenameOpen(null)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
              <button onClick={doRename} className="px-4 h-8 rounded text-sm text-white bg-[#1677ff] hover:bg-[#0958d9]">确认</button>
            </div>
          </div>
        </div>
      )}

      <RemoteComponentCreator
        open={creatorOpen}
        onClose={() => setCreatorOpen(false)}
        onCreated={(n) => {
          const meta = addCustomComponent({ name: n, version: '1.0.0', desc: '', entry: 'App.vue' });
          setComponentItems(prev => ({ ...prev, chart: [{ id: meta.id, name: meta.name, cat: 'chart' }, ...prev.chart] }));
          onToast(`远程组件「${n}」已保存`, 'success');
          setCreatorOpen(false);
        }}
      />

      {/* Import custom component dialog */}
      {importOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60" onClick={() => setImportOpen(false)}>
          <div className="w-[560px] max-h-[88vh] flex flex-col rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#4a9eff]" />
                <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>导入自定义组件</span>
              </div>
              <button onClick={() => setImportOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-4 overflow-y-auto scrollbar-thin">
              <div className="mb-4 px-3 py-2.5 rounded bg-[#1677ff]/10 border border-[#1677ff]/30 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-[#4a9eff] mt-0.5 shrink-0" />
                <div className="text-[12px] text-[#c8dcf8] leading-relaxed">
                  当平台预置组件无法满足需求时，按规范封装的前端组件可上架后由业务用户像原生组件一样拖拽使用。
                  <button onClick={() => setSpecOpen(true)} className="ml-1 text-[#4a9eff] hover:underline inline-flex items-center gap-1">
                    <BookOpen className="w-3 h-3" /> 查看规范
                  </button>
                </div>
              </div>
              <div className="space-y-3.5">
                <Field label="组件名称" required>
                  <input value={importForm.name} onChange={e => setImportForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="例如：自定义流量仪表盘"
                    className="w-full h-8 px-2.5 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff]" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="版本号">
                    <input value={importForm.version} onChange={e => setImportForm(f => ({ ...f, version: e.target.value }))}
                      placeholder="1.0.0"
                      className="w-full h-8 px-2.5 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff]" />
                  </Field>
                  <Field label="入口文件">
                    <input value={importForm.entry} onChange={e => setImportForm(f => ({ ...f, entry: e.target.value }))}
                      placeholder="index.js"
                      className="w-full h-8 px-2.5 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff]" />
                  </Field>
                </div>
                <Field label="组件描述">
                  <textarea value={importForm.desc} onChange={e => setImportForm(f => ({ ...f, desc: e.target.value }))}
                    rows={2} placeholder="简要描述组件功能、使用场景等"
                    className="w-full px-2.5 py-1.5 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff] resize-none" />
                </Field>
                <Field label="组件包" required>
                  <label className="block">
                    <input type="file" accept=".zip,.tgz,.tar.gz,.js" className="hidden"
                      onChange={e => setImportForm(f => ({ ...f, file: e.target.files?.[0] || null }))} />
                    <div className="px-4 py-5 rounded border-2 border-dashed border-[#1a3a6e] hover:border-[#1677ff] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all">
                      {importForm.file ? (
                        <>
                          <FileCode2 className="w-6 h-6 text-[#4a9eff]" />
                          <span className="text-xs text-[#e8f4ff]">{importForm.file.name}</span>
                          <span className="text-[11px] text-[#4a6a96]">{(importForm.file.size / 1024).toFixed(1)} KB · 点击重新选择</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-5 h-5 text-[#4a9eff]" />
                          <span className="text-xs text-[#c8dcf8]">点击上传组件包</span>
                          <span className="text-[11px] text-[#4a6a96]">支持 .zip / .tgz / .js 格式（含 manifest.json）</span>
                        </>
                      )}
                    </div>
                  </label>
                </Field>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setImportOpen(false)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
              <button onClick={handleImportSubmit} className="px-4 h-8 rounded text-sm text-white bg-[#1677ff] hover:bg-[#0958d9]">上架到平台</button>
            </div>
          </div>
        </div>
      )}

      {/* Spec dialog */}
      {specOpen && (
        <div className="fixed inset-0 z-[410] flex items-center justify-center bg-black/60" onClick={() => setSpecOpen(false)}>
          <div className="w-[600px] max-h-[80vh] flex flex-col rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#4a9eff]" />
                <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>自定义组件封装规范</span>
              </div>
              <button onClick={() => setSpecOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-4 overflow-y-auto scrollbar-thin space-y-3 text-xs text-[#c8dcf8] leading-relaxed">
              <SpecSection title="① 目录结构">
                <pre className="px-3 py-2 rounded bg-[#03142d] border border-[#1a3a6e] text-[#8ba8c8] text-[11px] leading-5 overflow-x-auto">{`my-component/\n├── manifest.json     // 组件元数据\n├── index.js          // UMD 入口（导出默认组件）\n├── preview.svg       // 缩略图\n└── README.md         // 使用说明`}</pre>
              </SpecSection>
            </div>
            <div className="flex items-center justify-end px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setSpecOpen(false)} className="px-4 h-8 rounded text-sm text-white bg-[#1677ff] hover:bg-[#0958d9]">我已了解</button>
            </div>
          </div>
        </div>
      )}

      {/* Add dialog */}
      {addOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60" onClick={() => setAddOpen(false)}>
          <div className="w-[480px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>
                {tab === 'components' ? '导入组件' : tab === 'glyphs' ? '上传图元' : '导入素材'}
              </span>
              <button onClick={() => setAddOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5">
              {tab === 'components' ? (
                <div className="grid grid-cols-2 gap-3">
                  {['ECharts 图表', 'Element UI', 'Ant Design', 'Bootstrap'].map(lib => (
                    <button key={lib} onClick={() => handleAddImport(lib)}
                      className="flex items-center gap-2 px-4 py-3 rounded-lg border border-[#1a3a6e] hover:border-[#1677ff] hover:bg-[#1677ff]/5 transition-all text-sm text-[#c8dcf8]">
                      <Plus className="w-3.5 h-3.5 text-[#4a9eff]" />{lib}
                    </button>
                  ))}
                </div>
              ) : tab === 'glyphs' ? (
                <label className="block">
                  <input type="file" multiple accept=".png,.jpg,.jpeg,.gif,.svg,.dxf" className="hidden" onChange={handleGlyphFile} />
                  <div className="px-4 py-8 rounded-lg border-2 border-dashed border-[#1a3a6e] hover:border-[#1677ff] flex flex-col items-center justify-center gap-2 cursor-pointer transition-all">
                    <ImageIcon className="w-8 h-8 text-[#4a9eff]" />
                    <span className="text-sm text-[#c8dcf8]">点击选择图元文件</span>
                    <span className="text-[11px] text-[#4a6a96]">支持 png / jpg / gif / svg / dxf 格式</span>
                  </div>
                </label>
              ) : (
                <label className="block">
                  <input type="file" multiple accept=".png,.jpg,.jpeg,.gif" className="hidden" onChange={handleMaterialFile} />
                  <div className="px-4 py-8 rounded-lg border-2 border-dashed border-[#1a3a6e] hover:border-[#1677ff] flex flex-col items-center justify-center gap-2 cursor-pointer transition-all">
                    <Plus className="w-6 h-6 text-[#4a9eff]" />
                    <span className="text-sm text-[#c8dcf8]">点击选择本地素材</span>
                    <span className="text-[11px] text-[#4a6a96]">支持 png / jpg / gif 格式</span>
                  </div>
                </label>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setAddOpen(false)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
            </div>
          </div>
        </div>
      )}

      {catEditOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60" onClick={() => setCatEditOpen(null)}>
          <div className="w-[380px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>{catEditOpen.mode === 'add' ? '新增分类' : '重命名分类'}</span>
              <button onClick={() => setCatEditOpen(null)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4"/></button>
            </div>
            <div className="px-5 py-4">
              <input
                value={catEditOpen.value}
                onChange={e => setCatEditOpen({ ...catEditOpen, value: e.target.value })}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    if (catEditOpen.mode === 'add') addCategory(catEditOpen.value);
                    else if (catEditOpen.key) renameCategory(catEditOpen.key, catEditOpen.value);
                    setCatEditOpen(null);
                  }
                }}
                placeholder="分类名称"
                autoFocus
                className="w-full px-3 h-9 rounded bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] text-sm outline-none focus:border-[#1677ff]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setCatEditOpen(null)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
              <button onClick={() => {
                if (catEditOpen.mode === 'add') addCategory(catEditOpen.value);
                else if (catEditOpen.key) renameCategory(catEditOpen.key, catEditOpen.value);
                setCatEditOpen(null);
              }} className="px-4 h-8 rounded text-sm text-white bg-[#1677ff] hover:bg-[#0958d9]">确认</button>
            </div>
          </div>
        </div>
      )}

      <VectorDrawModal
        open={vectorOpen}
        onClose={() => setVectorOpen(false)}
        onPublish={(svg, name) => {
          const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
          const newItem: ItemCard = { id: `g${Date.now()}`, name: name || '矢量图元', cat: glyphCat, url };
          setGlyphItems(prev => ({ ...prev, [glyphCat]: [newItem, ...prev[glyphCat]] }));
          onToast(`已发布矢量图元「${newItem.name}」`, 'success');
          setVectorOpen(false);
        }}
      />

      <CodeDrivenShapeModal
        open={codeShapeOpen}
        onClose={() => setCodeShapeOpen(false)}
        onRegister={(svg, name) => {
          const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
          const newItem: ItemCard = { id: `g${Date.now()}`, name: name || '代码图元', cat: glyphCat, url };
          setGlyphItems(prev => ({ ...prev, [glyphCat]: [newItem, ...prev[glyphCat]] }));
          onToast(`已注册代码图元「${newItem.name}」`, 'success');
          setCodeShapeOpen(false);
        }}
      />
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] text-[#8ba8c8] mb-1.5">
        {required && <span className="text-[#ff4d4f] mr-0.5">*</span>}{label}
      </div>
      {children}
    </div>
  );
}

function SpecSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[#4a9eff] mb-1.5" style={{ fontWeight: 600 }}>{title}</div>
      {children}
    </div>
  );
}

function ItemThumb({ tab, cat, name, idx }: { tab: Tab; cat: string; name: string; idx: number }) {
  const i = idx % 8;
  if (tab === 'components') {
    if (cat === 'chart') {
      const colors = ['#1677ff','#06b6d4','#22c55e','#a855f7','#f97316','#eab308','#ef4444','#06b6d4'];
      const c = colors[i];
      const bars = [40,65,35,80,55,75,45,90];
      return (
        <svg width="100%" height="100%" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid meet" className="p-4">
          {bars.slice(0,6).map((h,j)=>(
            <rect key={j} x={8+j*18} y={70-h*0.5} width="12" height={h*0.5} rx="2" fill={c} opacity="0.7+j*0.03"/>
          ))}
        </svg>
      );
    }
    const colors2 = ['#8ba8c8','#4a9eff','#22c55e'];
    return (
      <div className="w-16 h-16 rounded-xl flex items-center justify-center" style={{background:`${colors2[i%3]}22`}}>
        <span className="text-xs text-[#8ba8c8]">{cat}</span>
      </div>
    );
  }
  if (tab === 'glyphs') {
    const glyphColors = ['#1677ff','#22c55e','#f97316','#a855f7','#06b6d4','#eab308'];
    const c = glyphColors[i % glyphColors.length];
    return (
      <svg viewBox="0 0 80 60" className="w-24 h-16">
        {cat === 'pump' && (
          <g fill="none" stroke={c} strokeWidth="2">
            <circle cx="40" cy="30" r="16" opacity="0.8"/>
            <line x1="8" y1="30" x2="24" y2="30"/>
            <line x1="56" y1="30" x2="72" y2="30"/>
            <polygon points="40,18 48,30 32,30" fill={c} opacity="0.5"/>
          </g>
        )}
        {cat === 'pipe' && (
          <g fill="none" stroke={c} strokeWidth="2.5" strokeLinecap="round">
            <line x1="6" y1="22" x2="74" y2="22" opacity="0.8"/>
            <line x1="6" y1="38" x2="74" y2="38" opacity="0.8"/>
            <rect x="30" y="16" width="20" height="28" rx="2" fill={c} opacity="0.2" stroke={c}/>
          </g>
        )}
        {cat === 'valve' && (
          <g fill="none" stroke={c} strokeWidth="2">
            <polygon points="30,20 50,30 30,40" fill={c} opacity="0.4"/>
            <polygon points="50,20 30,30 50,40" fill={c} opacity="0.4"/>
            <line x1="6" y1="30" x2="30" y2="30"/>
            <line x1="50" y1="30" x2="74" y2="30"/>
            <line x1="40" y1="14" x2="40" y2="20" strokeWidth="3"/>
          </g>
        )}
        {(cat === 'vehicle' || cat === 'shape' || cat === 'other') && (
          <g>
            <rect x="15" y="20" width="50" height="28" rx="4" fill={c} opacity="0.3" stroke={c} strokeWidth="1.5"/>
            <rect x="20" y="15" width="35" height="15" rx="3" fill={c} opacity="0.2" stroke={c} strokeWidth="1"/>
            <circle cx="25" cy="48" r="6" fill={c} opacity="0.7"/>
            <circle cx="55" cy="48" r="6" fill={c} opacity="0.7"/>
          </g>
        )}
      </svg>
    );
  }
  // materials
  const matColors = ['#1677ff','#06b6d4','#22c55e','#a855f7','#f97316','#eab308','#ef4444','#8ba8c8'];
  const mc = matColors[i];
  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <div className="w-full h-full rounded border-2 flex items-center justify-center" style={{borderColor:`${mc}66`,background:`${mc}11`}}>
        <span className="text-xs" style={{color:mc}}>{name.substring(0,6)}</span>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Search, Plus, Trash2, CheckSquare, Check, X, FileBox, Pencil, Play } from 'lucide-react';

interface Template {
  id: string; name: string; accent: string; bg: string;
}

const initTemplates: Template[] = [
  { id: 'tpl1', name: '加气站监控大屏', accent: '#1677ff', bg: 'linear-gradient(135deg,#03142d,#1a3a6e)' },
  { id: 'tpl2', name: '智慧能源中心', accent: '#06b6d4', bg: 'linear-gradient(135deg,#0a1f3e,#0e3a5f)' },
  { id: 'tpl3', name: '工业仪表面板', accent: '#22c55e', bg: 'linear-gradient(135deg,#021a1f,#0f3b3a)' },
  { id: 'tpl4', name: '数据分析中心', accent: '#a855f7', bg: 'linear-gradient(135deg,#160d2e,#3b1c5a)' },
  { id: 'tpl5', name: '物联网络拓扑', accent: '#f97316', bg: 'linear-gradient(135deg,#2a1502,#5e2a07)' },
  { id: 'tpl6', name: '管网调度大屏', accent: '#eab308', bg: 'linear-gradient(135deg,#1f1602,#3d2c08)' },
  { id: 'tpl7', name: '城市孪生总览', accent: '#ec4899', bg: 'linear-gradient(135deg,#1f0e1c,#4a1a3a)' },
  { id: 'tpl8', name: '安全监测平台', accent: '#ef4444', bg: 'linear-gradient(135deg,#2a0808,#5e1414)' },
];

interface Props {
  onToast: (text: string, type?: 'info' | 'success' | 'error') => void;
  onCreateProject: () => void;
}

export function TemplateLibrary({ onToast, onCreateProject }: Props) {
  const [templates, setTemplates] = useState(initTemplates);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState<{ ids: string[] } | null>(null);

  const filtered = templates.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));
  const allSelected = filtered.length > 0 && filtered.every(t => selectedIds.has(t.id));

  const toggleSelect = (id: string) =>
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const handleSelectAll = () => {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(t => t.id)));
  };

  const performDelete = (ids: string[]) => {
    setTemplates(prev => prev.filter(t => !ids.includes(t.id)));
    setSelectedIds(new Set());
    onToast(`已删除 ${ids.length} 个模版`, 'success');
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) { onToast('请先选择要删除的模版', 'error'); return; }
    setConfirmOpen({ ids: Array.from(selectedIds) });
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#03142d]">
      {/* Tab + Action Bar */}
      <div className="flex items-center justify-between px-6 shrink-0 bg-[#03142d] border-b border-[#1a3a6e]">
        <div className="flex items-center">
          <button className="relative px-5 py-4 text-sm text-[#4a9eff]">
            模版
            <div className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full bg-[#1677ff]" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 h-8 rounded bg-[#0a1f3e] border border-[#1a3a6e] focus-within:border-[#1677ff]">
            <Search className="w-3.5 h-3.5 text-[#4a6a96]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索模版"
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
          <button
            onClick={onCreateProject}
            className="flex items-center gap-1.5 px-3 h-8 rounded text-xs text-white bg-[#1677ff] hover:bg-[#0958d9] transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> 新增
          </button>
        </div>
      </div>

      {/* Cards content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        {filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-[#4a6a96] gap-3">
            <FileBox className="w-12 h-12 text-[#2a4a7e]" />
            <span className="text-sm">暂无模版</span>
          </div>
        ) : (
          <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))' }}>
            {filtered.map(tpl => {
              const isSel = selectedIds.has(tpl.id);
              return (
                <div
                  key={tpl.id}
                  onClick={() => toggleSelect(tpl.id)}
                  className={`group rounded-xl overflow-hidden cursor-pointer transition-all flex flex-col
                    ${isSel
                      ? 'border-2 border-[#1677ff] shadow-lg shadow-[#1677ff]/20'
                      : 'border border-[#1a3a6e] hover:border-[#2a5aae] hover:shadow-lg hover:shadow-[#1677ff]/10'}`}
                  style={{ width: '100%', maxWidth: 580 }}
                >
                  {/* Thumbnail */}
                  <div className="relative" style={{ height: 220, background: tpl.bg }}>
                    <div className="absolute inset-3 flex flex-col gap-1.5">
                      <div className="h-5 rounded" style={{ background: `${tpl.accent}33` }} />
                      <div className="flex-1 grid grid-cols-3 gap-1.5">
                        <div className="rounded border" style={{ borderColor: `${tpl.accent}55` }}>
                          <div className="h-full p-1.5 flex flex-col gap-1">
                            <div className="h-1.5 rounded w-3/4" style={{ background: `${tpl.accent}55` }} />
                            <div className="flex-1 flex items-end gap-0.5">
                              {[40, 70, 35, 80, 55].map((h, i) => (
                                <div key={i} className="flex-1 rounded-t" style={{ background: tpl.accent, height: `${h}%`, opacity: 0.6 + i * 0.08 }} />
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="rounded border flex items-center justify-center" style={{ borderColor: `${tpl.accent}55` }}>
                          <div className="w-12 h-12 rounded-full border-4" style={{ borderColor: tpl.accent, borderTopColor: 'transparent' }} />
                        </div>
                        <div className="rounded border" style={{ borderColor: `${tpl.accent}55` }}>
                          <div className="h-full p-1.5 flex flex-col gap-1">
                            {[1, 2, 3, 4].map(i => (
                              <div key={i} className="h-1.5 rounded" style={{ background: `${tpl.accent}33`, width: `${100 - i * 10}%` }} />
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="h-7 rounded grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map(i => (
                          <div key={i} className="rounded border flex items-center justify-center" style={{ borderColor: `${tpl.accent}55` }}>
                            <div className="text-[9px]" style={{ color: tpl.accent, fontWeight: 700 }}>{Math.floor(Math.random() * 99) + 10}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {/* Checkbox */}
                    <div
                      onClick={e => { e.stopPropagation(); toggleSelect(tpl.id); }}
                      className={`absolute top-2 left-2 w-5 h-5 rounded flex items-center justify-center cursor-pointer transition-all z-10
                        ${isSel
                          ? 'bg-[#1677ff] border-2 border-[#1677ff] opacity-100'
                          : 'bg-black/40 border-2 border-white/70 opacity-0 group-hover:opacity-100 hover:border-[#4a9eff]'}`}
                    >
                      {isSel && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                  {/* Footer */}
                  <div className="flex items-center justify-between px-3 py-2.5 bg-[#0a1f3e] border-t border-[#1a3a6e]">
                    <div className="text-sm text-[#d6eaff] truncate flex-1 mr-2">{tpl.name}</div>
                    <div className="flex items-center gap-1 shrink-0">
                      {/* 使用 */}
                      <button
                        onClick={e => { e.stopPropagation(); onCreateProject(); onToast(`已使用模版「${tpl.name}」创建项目`, 'success'); }}
                        className="flex items-center gap-1 px-2 h-6 rounded text-[11px] text-[#4a9eff] bg-[#1677ff]/10 border border-[#1677ff]/30 hover:bg-[#1677ff]/20 hover:border-[#1677ff] transition-all"
                        title="使用此模版创建项目"
                      >
                        <Play className="w-2.5 h-2.5" />
                        使用
                      </button>
                      {/* 编辑 */}
                      <button
                        onClick={e => { e.stopPropagation(); onToast(`已进入模版「${tpl.name}」编辑`, 'info'); }}
                        className="flex items-center gap-1 px-2 h-6 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#c8dcf8] hover:border-[#2a5aae] transition-all"
                        title="编辑此模版"
                      >
                        <Pencil className="w-2.5 h-2.5" />
                        编辑
                      </button>
                      {/* 删除 */}
                      <button
                        onClick={e => { e.stopPropagation(); setConfirmOpen({ ids: [tpl.id] }); }}
                        className="w-6 h-6 rounded flex items-center justify-center text-[#8ba8c8] hover:text-[#ff4d4f] hover:bg-[#ff4d4f]/10 transition-all"
                        title="删除"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60" onClick={() => setConfirmOpen(null)}>
          <div className="w-[400px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>确认删除</span>
              <button onClick={() => setConfirmOpen(null)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 text-sm text-[#c8dcf8]">
              确定要删除选中的 <span className="text-[#ff4d4f]">{confirmOpen.ids.length}</span> 个模版？此操作不可恢复。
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
    </div>
  );
}
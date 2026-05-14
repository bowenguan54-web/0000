import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  X, Play, Bug, FlaskConical, Save, FileCode2,
  Terminal, CircleDot, FastForward,
  ChevronRight, ChevronDown, Package, FunctionSquare,
  Cpu, Info, Plus, Upload, Download, AlertTriangle,
  Trash2, Edit3, Lightbulb, Folder, FolderOpen,
  CheckCircle2, FileText, PenLine,
} from 'lucide-react';

interface ScriptEditorModalProps {
  open: boolean;
  onClose: () => void;
  initialCode?: string;
  elementName?: string;
  onSave?: (code: string) => void;
}

const KEYWORDS = ['const','let','var','function','return','if','else','for','while','break','continue','class','new','this','import','export','from','async','await','try','catch','finally','throw','typeof','instanceof','switch','case','default','null','undefined','true','false'];
const BUILTINS = ['console','Math','JSON','Object','Array','String','Number','Boolean','Date','Promise','setTimeout','setInterval','clearTimeout','clearInterval','twin','api','data','event','element'];

const DEFAULT_CODE = `// 数字孪生平台脚本 - 支持 JavaScript 语法
// 工具 API: 通过右侧面板「使用」按钮插入

function onClick(e) {
  const value = data.read('pump.flow');
  if (value > 100) {
    twin.alert('流量超限: ' + value);
    api.notify({ level: 'warn', msg: 'flow high' });
  }
  element.setStyle({ fill: '#ff4d4f' });
}

twin.on('click', onClick);
`;

const ERROR_SAMPLE_CODE = `// ⚠️ 错误示例 - 故意包含多种常见错误
function onClick(e) {
  cosnt value = data.read('pump.flow';   // 拼写: cosnt; 缺少右括号
  if (value > 100 {                       // 缺少右括号
    twin.alert('告警'
    reutrn value;                         // 拼写: reutrn
  }
  element.setStyle({ fill: '#ff4d4f' );  // 花括号/圆括号不匹配
`;

// ─── 函数库 ────────────────────────────────────────────────────────────────
const FUNCTION_LIBRARY = [
  { category: '分类1', items: ['Math.abs(x)', 'Math.ceil(x)', 'Math.floor(x)', 'Math.round(x)', 'Math.max(...vals)', 'Math.min(...vals)', 'Math.random()', 'Math.pow(base, exp)', 'Math.sqrt(x)', 'Math.log(x)'] },
  { category: '分类2', items: ['str.split(sep)', 'str.trim()', 'str.replace(a, b)', 'str.indexOf(s)', 'str.slice(s, e)', 'str.substring(s, e)', 'str.toUpperCase()', 'str.toLowerCase()', 'str.includes(s)', 'str.startsWith(s)', 'str.padStart(n, c)'] },
  { category: '分类3', items: ['arr.map(fn)', 'arr.filter(fn)', 'arr.reduce(fn, init)', 'arr.find(fn)', 'arr.findIndex(fn)', 'arr.forEach(fn)', 'arr.push(v)', 'arr.pop()', 'arr.shift()', 'arr.unshift(v)', 'arr.includes(v)', 'arr.sort(fn)', 'arr.slice(s, e)'] },
  { category: '分类4', items: ["Date.now()", 'new Date()', 'date.getTime()', 'date.toISOString()', 'date.toLocaleString()', 'date.getFullYear()', 'date.getMonth()', 'date.getDate()', 'date.getHours()', 'date.getMinutes()'] },
  { category: '分类5', items: ['JSON.stringify(obj)', 'JSON.parse(str)', 'Object.keys(obj)', 'Object.values(obj)', 'Object.assign(t, s)', 'Object.entries(obj)', '{ ...spread }'] },
];

// ─── 模块库 ────────────────────────────────────────────────────────────────
const MODULE_LIBRARY_DEFAULT = [
  { category: '分类1', items: ['twin', 'api', 'data', 'element', 'event', 'console'] },
  { category: '分类2', items: ['Math', 'JSON', 'Object', 'Array', 'String', 'Promise', 'Date'] },
  { category: '分类3', items: ['gasStation', 'monitor', 'alertCenter', 'logger', 'config'] },
  { category: '分类4', items: ['WebSocket', 'EventSource', 'fetch', 'XMLHttpRequest'] },
];

interface ApiItem {
  name: string;
  url: string;
  params: { name: string; type: string; required: boolean; desc: string }[];
  returns: string;
  example: string;
  snippet: string;
}

// ─── 数字孪生工具 API ────────────────────────────────────────────────────────
const TWIN_API_GROUPS: { category: string; items: ApiItem[] }[] = [
  {
    category: '分类1',
    items: [
      { name: '场景数据加载', url: '/api/v1/twin/scene/load', params: [{ name: 'sceneId', type: 'string', required: true, desc: '场景唯一标识 ID' }, { name: 'version', type: 'string', required: false, desc: '场景版本号，默认最新版' }], returns: `{ sceneId, name, nodes, edges, createdAt }`, example: `const scene = await api.request('/api/v1/twin/scene/load', {\n  method: 'POST',\n  body: JSON.stringify({ sceneId: 'gas-station-01' }),\n});`, snippet: `await api.request('/api/v1/twin/scene/load', { method: 'POST', body: JSON.stringify({ sceneId: '' }) })` },
      { name: '3D 模型节点控制', url: '/api/v1/twin/node/control', params: [{ name: 'nodeId', type: 'string', required: true, desc: '节点 ID（3D 场景内）' }, { name: 'action', type: "'show'|'hide'|'highlight'|'animate'", required: true, desc: '操作类型' }, { name: 'params', type: 'object', required: false, desc: '动作参数，如 { color, duration }' }], returns: `{ nodeId, applied }`, example: `await api.request('/api/v1/twin/node/control', {\n  method: 'POST',\n  body: JSON.stringify({ nodeId: 'pump-model-01', action: 'highlight' }),\n});`, snippet: `await api.request('/api/v1/twin/node/control', { method: 'POST', body: JSON.stringify({ nodeId: '', action: 'highlight' }) })` },
      { name: '数字孪生事件日志', url: '/api/v1/twin/events', params: [{ name: 'sceneId', type: 'string', required: true, desc: '场景 ID' }, { name: 'type', type: 'string', required: false, desc: '事件类型过滤' }, { name: 'limit', type: 'number', required: false, desc: '返回条数' }], returns: `{ total, events: [...] }`, example: `const logs = await api.request('/api/v1/twin/events?sceneId=gas-station-01&limit=20');`, snippet: `await api.request('/api/v1/twin/events?sceneId=&limit=20')` },
    ],
  },
  {
    category: '分类2',
    items: [
      { name: '设备状态查询', url: '/api/v1/device/status', params: [{ name: 'deviceId', type: 'string', required: true, desc: '设备 ID' }, { name: 'fields', type: 'string[]', required: false, desc: '指定返回字段' }], returns: `{ deviceId, status, metrics, lastUpdated }[]`, example: `const statuses = await api.request('/api/v1/device/status?deviceId=pump-01,valve-02');`, snippet: `await api.request('/api/v1/device/status?deviceId=')` },
      { name: '告警通知推送', url: '/api/v1/alert/notify', params: [{ name: 'level', type: "'info'|'warn'|'error'|'critical'", required: true, desc: '告警级别' }, { name: 'message', type: 'string', required: true, desc: '告警消息内容' }, { name: 'deviceId', type: 'string', required: false, desc: '关联设备 ID' }], returns: `{ alertId, sentAt, channels }`, example: `await api.request('/api/v1/alert/notify', {\n  method: 'POST',\n  body: JSON.stringify({ level: 'warn', message: '加气机压力超限' }),\n});`, snippet: `await api.request('/api/v1/alert/notify', { method: 'POST', body: JSON.stringify({ level: 'warn', message: '' }) })` },
    ],
  },
  {
    category: '分类3',
    items: [
      { name: '实时数据流订阅', url: '/api/v1/stream/subscribe', params: [{ name: 'topics', type: 'string[]', required: true, desc: '订阅的数据主题列表' }, { name: 'interval', type: 'number', required: false, desc: '推送间隔(ms)' }], returns: `{ streamId, topics, wsUrl }`, example: `const { wsUrl } = await api.request('/api/v1/stream/subscribe', {\n  method: 'POST',\n  body: JSON.stringify({ topics: ['pump.flow'] }),\n});`, snippet: `await api.request('/api/v1/stream/subscribe', { method: 'POST', body: JSON.stringify({ topics: [] }) })` },
      { name: '历史数据查询', url: '/api/v1/data/history', params: [{ name: 'path', type: 'string', required: true, desc: '数据路径，如 pump.flow' }, { name: 'startTime', type: 'string (ISO)', required: true, desc: '开始时间' }, { name: 'endTime', type: 'string (ISO)', required: true, desc: '结束时间' }], returns: `{ path, data: [...], unit }`, example: `const history = await api.request('/api/v1/data/history', {\n  method: 'POST',\n  body: JSON.stringify({ path: 'pump.flow', startTime: '...', endTime: '...' }),\n});`, snippet: `await api.request('/api/v1/data/history', { method: 'POST', body: JSON.stringify({ path: '', startTime: '', endTime: '' }) })` },
    ],
  },
];

function highlight(code: string): string {
  const escape = (s: string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let html = escape(code);
  html = html.replace(/('[^'\n]*'|"[^"\n]*")/g, m => `<span class="text-[#a5e075]">${m}</span>`);
  html = html.replace(/(\/\/[^\n]*)/g, '<span class="text-[#4a6a96] italic">$1</span>');
  html = html.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="text-[#f0a65d]">$1</span>');
  html = html.replace(new RegExp(`\\b(${KEYWORDS.join('|')})\\b`,'g'), '<span class="text-[#c084fc]">$1</span>');
  html = html.replace(new RegExp(`\\b(${BUILTINS.join('|')})\\b`,'g'), '<span class="text-[#4a9eff]">$1</span>');
  html = html.replace(/\b([A-Za-z_$][\w$]*)(?=\s*\()/g, '<span class="text-[#ffd76b]">$1</span>');
  return html;
}

interface LintError {
  line: number;
  col?: number;
  msg: string;
  hint?: string;
  severity: 'error' | 'warn';
}

function lint(code: string): LintError[] {
  const errors: LintError[] = [];
  const lines = code.split('\n');
  let braces = 0, parens = 0, brackets = 0;
  const TYPOS: Record<string, string> = { funtcion: 'function', reutrn: 'return', cosnt: 'const', conosle: 'console', lenght: 'length', flase: 'false', ture: 'true' };
  lines.forEach((l, i) => {
    for (const c of l) {
      if (c === '{') braces++; else if (c === '}') braces--;
      if (c === '(') parens++; else if (c === ')') parens--;
      if (c === '[') brackets++; else if (c === ']') brackets--;
    }
    Object.keys(TYPOS).forEach(t => {
      const m = new RegExp(`\\b${t}\\b`).exec(l);
      if (m) errors.push({ line: i+1, col: m.index+1, msg: `拼写错误: "${t}"`, hint: `应为 "${TYPOS[t]}"`, severity: 'error' });
    });
    if (/=\s*$/.test(l.replace(/\/\/.*$/, '').trim())) {
      errors.push({ line: i+1, msg: '赋值表达式不完整', hint: '右侧缺少表达式或意外换行', severity: 'warn' });
    }
    if (/[^=!<>]=[^=]/.test(l) && /\bif\s*\(/.test(l)) {
      errors.push({ line: i+1, msg: '条件中使用了 = 而非 ==', hint: '相等比较应使用 === 或 ==', severity: 'warn' });
    }
  });
  if (braces !== 0) errors.push({ line: lines.length, msg: `花括号不匹配 (${braces > 0 ? '缺 }' : '多 }'})`, hint: '检查所有 { } 配对', severity: 'error' });
  if (parens !== 0) errors.push({ line: lines.length, msg: `圆括号不匹配 (${parens > 0 ? '缺 )' : '多 )'})`, hint: '检查所有 ( ) 配对', severity: 'error' });
  if (brackets !== 0) errors.push({ line: lines.length, msg: `方括号不匹配`, hint: '检查所有 [ ] 配对', severity: 'error' });
  return errors;
}

// ─── API Detail Panel ──────────────────────────────────────────────────────
function ApiDetail({ item, onClose, onUse }: { item: ApiItem; onClose: () => void; onUse: () => void }) {
  return (
    <div className="absolute inset-0 bg-[#071629] z-10 flex flex-col overflow-hidden">
      <div className="shrink-0 flex items-center justify-between px-3 py-2 bg-[#0a1830] border-b border-[#1a3a6e]">
        <span className="text-[11px] text-[#c8dcf8] font-medium truncate mr-2">{item.name}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={onUse} className="px-2 h-6 rounded text-[10px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90">使用</button>
          <button onClick={onClose} className="text-[#4a6a96] hover:text-[#ef4444]"><X className="w-3 h-3" /></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin px-3 py-2 space-y-3 text-[11px]">
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">接口地址</div>
          <div className="bg-[#03142d] rounded px-2 py-1 font-mono text-[#4a9eff] text-[10px] break-all">{item.url}</div>
        </div>
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">请求参数</div>
          <div className="space-y-1">
            {item.params.map(p => (
              <div key={p.name} className="bg-[#03142d] rounded px-2 py-1.5">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[#ffd76b] font-mono">{p.name}</span>
                  <span className="text-[#a5e075] text-[9px]">{p.type}</span>
                  {p.required
                    ? <span className="text-[9px] px-1 rounded bg-[#ef4444]/15 text-[#ef4444]">必填</span>
                    : <span className="text-[9px] px-1 rounded bg-[#4a6a96]/20 text-[#4a6a96]">可选</span>
                  }
                </div>
                <div className="text-[#8ba8c8] text-[10px]">{p.desc}</div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">返回示例</div>
          <pre className="bg-[#03142d] rounded px-2 py-1.5 font-mono text-[10px] text-[#a5e075] whitespace-pre-wrap break-words leading-[16px]">{item.returns}</pre>
        </div>
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">调用示例</div>
          <pre className="bg-[#03142d] rounded px-2 py-1.5 font-mono text-[10px] text-[#c8dcf8] whitespace-pre-wrap break-words leading-[16px]">{item.example}</pre>
        </div>
      </div>
    </div>
  );
}

// ─── 类型定义 ──────────────────────────────────────────────────────────────
interface FunctionCategory { id: string; name: string; }
interface CustomFunction { id: string; categoryId: string; name: string; params: string; body: string; }
interface CustomModule { id: string; name: string; code: string; }

// ─── 确认删除弹窗 ──────────────────────────────────────────────────────────
function ConfirmDeleteDialog({
  label, onConfirm, onCancel,
}: { label: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="absolute inset-0 bg-black/60 z-30 flex items-center justify-center rounded-lg">
      <div className="bg-[#0a1830] border border-[#ef4444]/50 rounded-xl p-5 w-72 shadow-2xl">
        <div className="flex items-center gap-2 text-[#ef4444] mb-3">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="text-sm font-semibold">确认删除</span>
        </div>
        <p className="text-[11px] text-[#c8dcf8] mb-1">
          即将删除：<span className="text-[#ffd76b] font-mono font-semibold">{label}</span>
        </p>
        <p className="text-[11px] text-[#ef4444]/70 mb-4">此操作不可恢复，请谨慎操作。</p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#4a9eff] hover:text-[#c8dcf8]"
          >取消</button>
          <button
            onClick={onConfirm}
            className="px-3 h-7 rounded text-[11px] text-white bg-[#ef4444] hover:bg-[#ef4444]/80 flex items-center gap-1"
          ><Trash2 className="w-3 h-3" />确认删除</button>
        </div>
      </div>
    </div>
  );
}

// ─── 函数管理弹窗（全新设计）──────────────────────────────────────────────
function FunctionManager({
  open, onClose,
  categories, onChangeCategories,
  fns, onChange, onInsert,
}: {
  open: boolean; onClose: () => void;
  categories: FunctionCategory[];
  onChangeCategories: (cats: FunctionCategory[]) => void;
  fns: CustomFunction[];
  onChange: (next: CustomFunction[]) => void;
  onInsert: (snippet: string) => void;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [hoveredFnId, setHoveredFnId] = useState<string | null>(null);
  const [selectedFnId, setSelectedFnId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editBuf, setEditBuf] = useState<CustomFunction | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newFnBuf, setNewFnBuf] = useState<Omit<CustomFunction, 'id'>>({ categoryId: '', name: '', params: '', body: '  return null;' });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isAddingCat, setIsAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const dropRef = useRef<HTMLDivElement>(null);
  const newCatInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAddingCat) newCatInputRef.current?.focus();
  }, [isAddingCat]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!open) return null;

  const selectedFn = fns.find(f => f.id === selectedFnId) ?? null;

  const toggleCollapse = (id: string) =>
    setCollapsed(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    onChangeCategories([...categories, { id: 'cat-' + Date.now(), name: newCatName.trim() }]);
    setNewCatName('');
    setIsAddingCat(false);
  };

  const startCreateFn = () => {
    setIsCreating(true);
    setSelectedFnId(null);
    setIsEditing(false);
    setEditBuf(null);
    setNewFnBuf({ categoryId: categories[0]?.id ?? '', name: '', params: '', body: '  return null;' });
    setDropdownOpen(false);
  };

  const handleSaveCreate = () => {
    if (!newFnBuf.name.trim()) return;
    onChange([...fns, { ...newFnBuf, id: 'fn-' + Date.now() }]);
    setIsCreating(false);
  };

  const handleStartEdit = (fn: CustomFunction) => {
    setEditBuf({ ...fn });
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    if (!editBuf) return;
    onChange(fns.map(f => f.id === editBuf.id ? editBuf : f));
    setSelectedFnId(editBuf.id);
    setIsEditing(false);
  };

  const handleDelete = (id: string) => {
    onChange(fns.filter(f => f.id !== id));
    if (selectedFnId === id) { setSelectedFnId(null); setIsEditing(false); }
    setConfirmDeleteId(null);
  };

  // ─── Right panel ─────────────────────────────────────────────────────────
  let rightContent: React.ReactNode;
  if (isCreating) {
    rightContent = (
      <div className="flex-1 overflow-y-auto p-4">
        <div className="text-xs text-[#4a9eff] font-semibold mb-4 flex items-center gap-2">
          <Plus className="w-3.5 h-3.5" />新增函数
        </div>
        <div className="space-y-3 text-[11px]">
          <div>
            <div className="text-[#4a6a96] mb-1">所属分类</div>
            {categories.length === 0 ? (
              <div className="text-[10px] text-[#ef4444]/80 px-2 py-1 bg-[#ef4444]/10 rounded">请先在左侧创建一个分类</div>
            ) : (
              <select
                value={newFnBuf.categoryId}
                onChange={e => setNewFnBuf(p => ({ ...p, categoryId: e.target.value }))}
                className="w-full h-7 px-2 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] outline-none focus:border-[#1677ff]"
              >
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
          </div>
          <div>
            <div className="text-[#4a6a96] mb-1">函数名</div>
            <input
              value={newFnBuf.name}
              onChange={e => setNewFnBuf(p => ({ ...p, name: e.target.value }))}
              placeholder="myFunction"
              className="w-full h-7 px-2 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono outline-none focus:border-[#1677ff] placeholder:text-[#4a6a96]"
            />
          </div>
          <div>
            <div className="text-[#4a6a96] mb-1">参数（逗号分隔）</div>
            <input
              value={newFnBuf.params}
              onChange={e => setNewFnBuf(p => ({ ...p, params: e.target.value }))}
              placeholder="a, b, options"
              className="w-full h-7 px-2 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono outline-none focus:border-[#1677ff] placeholder:text-[#4a6a96]"
            />
          </div>
          <div>
            <div className="text-[#4a6a96] mb-1">函数体</div>
            <textarea
              value={newFnBuf.body}
              onChange={e => setNewFnBuf(p => ({ ...p, body: e.target.value }))}
              rows={8}
              className="w-full px-2 py-1.5 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono text-[11px] outline-none focus:border-[#1677ff] resize-none leading-[18px]"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSaveCreate}
              disabled={!newFnBuf.name.trim() || categories.length === 0}
              className="flex items-center gap-1 px-3 h-7 rounded text-[11px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] disabled:opacity-40 disabled:cursor-not-allowed"
            ><CheckCircle2 className="w-3 h-3" />保存</button>
            <button
              onClick={() => setIsCreating(false)}
              className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#4a9eff]"
            >取消</button>
          </div>
        </div>
      </div>
    );
  } else if (selectedFn) {
    if (isEditing && editBuf) {
      rightContent = (
        <div className="flex-1 overflow-y-auto p-4">
          <div className="text-xs text-[#ffd76b] font-semibold mb-4 flex items-center gap-2">
            <PenLine className="w-3.5 h-3.5" />编辑函数
          </div>
          <div className="space-y-3 text-[11px]">
            <div>
              <div className="text-[#4a6a96] mb-1">所属分类</div>
              <select
                value={editBuf.categoryId}
                onChange={e => setEditBuf(p => p ? { ...p, categoryId: e.target.value } : p)}
                className="w-full h-7 px-2 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] outline-none focus:border-[#1677ff]"
              >
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <div className="text-[#4a6a96] mb-1">函数名</div>
              <input
                value={editBuf.name}
                onChange={e => setEditBuf(p => p ? { ...p, name: e.target.value } : p)}
                className="w-full h-7 px-2 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono outline-none focus:border-[#1677ff]"
              />
            </div>
            <div>
              <div className="text-[#4a6a96] mb-1">参数（逗号分隔）</div>
              <input
                value={editBuf.params}
                onChange={e => setEditBuf(p => p ? { ...p, params: e.target.value } : p)}
                className="w-full h-7 px-2 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono outline-none focus:border-[#1677ff]"
              />
            </div>
            <div>
              <div className="text-[#4a6a96] mb-1">函数体</div>
              <textarea
                value={editBuf.body}
                onChange={e => setEditBuf(p => p ? { ...p, body: e.target.value } : p)}
                rows={8}
                className="w-full px-2 py-1.5 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono text-[11px] outline-none focus:border-[#1677ff] resize-none leading-[18px]"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={handleSaveEdit}
                className="flex items-center gap-1 px-3 h-7 rounded text-[11px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff]"
              ><CheckCircle2 className="w-3 h-3" />保存</button>
              <button
                onClick={() => setIsEditing(false)}
                className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#4a9eff]"
              >取消</button>
            </div>
          </div>
        </div>
      );
    } else {
      const cat = categories.find(c => c.id === selectedFn.categoryId);
      rightContent = (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[#1a3a6e] bg-[#071629]">
            <div className="flex items-center gap-2">
              <FunctionSquare className="w-3.5 h-3.5 text-[#4a9eff]" />
              <span className="text-[11px] text-[#c8dcf8] font-mono font-semibold">{selectedFn.name}({selectedFn.params})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onInsert(`${selectedFn.name}(${selectedFn.params})`)}
                className="px-2 h-6 rounded text-[10px] text-[#ffd76b] border border-[#ffd76b]/40 hover:bg-[#ffd76b]/10"
              >插入调用</button>
              <button
                onClick={() => handleStartEdit(selectedFn)}
                className="flex items-center gap-1 px-2 h-6 rounded text-[10px] text-[#4a9eff] border border-[#4a9eff]/40 hover:bg-[#4a9eff]/10"
              ><Edit3 className="w-2.5 h-2.5" />编辑</button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-[11px]">
            {cat && (
              <div>
                <div className="text-[#4a6a96] mb-1">所属分类</div>
                <div className="text-[#8ba8c8] bg-[#071629] rounded px-2 py-1">{cat.name}</div>
              </div>
            )}
            <div>
              <div className="text-[#4a6a96] mb-1">函数名</div>
              <div className="text-[#ffd76b] font-mono bg-[#071629] rounded px-2 py-1">{selectedFn.name || '(未命名)'}</div>
            </div>
            <div>
              <div className="text-[#4a6a96] mb-1">参数</div>
              <div className="text-[#a5e075] font-mono bg-[#071629] rounded px-2 py-1">{selectedFn.params || '(无参数)'}</div>
            </div>
            <div>
              <div className="text-[#4a6a96] mb-1">函数体</div>
              <pre className="text-[#c8dcf8] font-mono text-[11px] bg-[#071629] rounded px-3 py-2 leading-[18px] whitespace-pre-wrap break-words">{selectedFn.body}</pre>
            </div>
          </div>
        </div>
      );
    }
  } else {
    rightContent = (
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        <FunctionSquare className="w-8 h-8 text-[#1a3a6e]" />
        <div className="text-[11px] text-[#4a6a96]">从左侧选择函数，或点击「+」新建</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[210] bg-black/70 flex items-center justify-center p-4">
      <div className="w-[720px] bg-[#03142d] border border-[#1a3a6e] rounded-xl shadow-2xl flex flex-col overflow-hidden" style={{ height: '78vh' }}>
        {/* Modal Header */}
        <div className="h-10 shrink-0 flex items-center justify-between px-4 bg-[#0a1830] border-b border-[#1a3a6e]">
          <div className="flex items-center gap-2 text-[#e8f4ff]">
            <FunctionSquare className="w-4 h-4 text-[#4a9eff]" />
            <span className="text-sm font-medium">函数管理</span>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded text-[#8ba8c8] hover:text-[#ef4444] hover:bg-[#ef4444]/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* ── Left Tree ──────────────────────────────────────────────── */}
          <div className="w-52 shrink-0 border-r border-[#1a3a6e] flex flex-col overflow-hidden bg-[#071629]">
            {/* Tree header */}
            <div className="h-9 shrink-0 flex items-center px-3 bg-[#0a1830] border-b border-[#1a3a6e]">
              <span className="text-[11px] text-[#8ba8c8] flex-1 font-medium">函数列表</span>
              <div className="relative" ref={dropRef}>
                <button
                  onClick={() => setDropdownOpen(p => !p)}
                  className={`w-6 h-6 flex items-center justify-center rounded text-[#4a9eff] hover:bg-[#4a9eff]/10 ${dropdownOpen ? 'bg-[#4a9eff]/10' : ''}`}
                  title="新增"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {dropdownOpen && (
                  <div className="absolute right-0 top-7 w-28 bg-[#0a1830] border border-[#1a3a6e] rounded-lg shadow-2xl z-20 overflow-hidden">
                    <button
                      onClick={() => { setIsAddingCat(true); setDropdownOpen(false); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-[#c8dcf8] hover:bg-[#1677ff]/15 hover:text-[#4a9eff]"
                    >
                      <Folder className="w-3 h-3" />新增分类
                    </button>
                    <button
                      onClick={startCreateFn}
                      className="w-full flex items-center gap-2 px-3 py-2 text-[11px] text-[#c8dcf8] hover:bg-[#1677ff]/15 hover:text-[#4a9eff]"
                    >
                      <FunctionSquare className="w-3 h-3" />新增函数
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Inline add category */}
            {isAddingCat && (
              <div className="px-2 py-2 border-b border-[#1a3a6e] bg-[#03142d]">
                <input
                  ref={newCatInputRef}
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleAddCategory(); if (e.key === 'Escape') { setIsAddingCat(false); setNewCatName(''); } }}
                  placeholder="分类名称"
                  className="w-full h-6 px-2 bg-[#071629] border border-[#1677ff]/60 rounded text-[11px] text-[#c8dcf8] outline-none placeholder:text-[#4a6a96]"
                />
                <div className="flex gap-1 mt-1.5">
                  <button onClick={handleAddCategory} className="flex-1 h-5 rounded text-[10px] text-white bg-[#1677ff]/80 hover:bg-[#1677ff]">确定</button>
                  <button onClick={() => { setIsAddingCat(false); setNewCatName(''); }} className="flex-1 h-5 rounded text-[10px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#4a9eff]">取消</button>
                </div>
              </div>
            )}

            {/* Tree content */}
            <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
              {categories.length === 0 && !isAddingCat && (
                <div className="px-3 py-6 text-center">
                  <Folder className="w-6 h-6 text-[#1a3a6e] mx-auto mb-2" />
                  <div className="text-[10px] text-[#4a6a96]">点击「+」新增分类</div>
                </div>
              )}
              {categories.map(cat => {
                const catFns = fns.filter(f => f.categoryId === cat.id);
                const isCollapsed = collapsed.has(cat.id);
                return (
                  <div key={cat.id}>
                    <button
                      onClick={() => toggleCollapse(cat.id)}
                      className="w-full flex items-center gap-1.5 px-2 py-1.5 text-[10px] text-[#8ba8c8] hover:text-[#c8dcf8] hover:bg-[#0a1830]/50 select-none"
                    >
                      {isCollapsed
                        ? <ChevronRight className="w-3 h-3 shrink-0 text-[#4a6a96]" />
                        : <ChevronDown className="w-3 h-3 shrink-0 text-[#4a6a96]" />
                      }
                      {isCollapsed
                        ? <Folder className="w-3 h-3 shrink-0 text-[#4a9eff]/50" />
                        : <FolderOpen className="w-3 h-3 shrink-0 text-[#4a9eff]" />
                      }
                      <span className="flex-1 text-left truncate">{cat.name}</span>
                      <span className="text-[9px] text-[#4a6a96]">{catFns.length}</span>
                    </button>
                    {!isCollapsed && catFns.map(fn => (
                      <div
                        key={fn.id}
                        onMouseEnter={() => setHoveredFnId(fn.id)}
                        onMouseLeave={() => setHoveredFnId(null)}
                        onClick={() => {
                          setSelectedFnId(fn.id);
                          setIsCreating(false);
                          setIsEditing(false);
                          setEditBuf(null);
                        }}
                        className={`flex items-center pl-7 pr-2 py-1 cursor-pointer border-l-2 transition-colors ${
                          selectedFnId === fn.id
                            ? 'border-[#4a9eff] bg-[#0a1830] text-[#4a9eff]'
                            : 'border-transparent hover:bg-[#0a1830]/50 text-[#8ba8c8] hover:text-[#c8dcf8]'
                        }`}
                      >
                        <span className="w-1 h-1 rounded-full bg-current shrink-0 mr-1.5 opacity-60" />
                        <span className="flex-1 text-[11px] font-mono truncate">{fn.name || '(未命名)'}</span>
                        {hoveredFnId === fn.id && (
                          <button
                            onClick={e => { e.stopPropagation(); setConfirmDeleteId(fn.id); }}
                            className="shrink-0 w-5 h-5 flex items-center justify-center rounded text-[#4a6a96] hover:text-[#ef4444] hover:bg-[#ef4444]/10"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    {!isCollapsed && catFns.length === 0 && (
                      <div className="pl-7 pr-2 py-1 text-[10px] text-[#4a6a96]/60 italic">暂无函数</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Right Content ─────────────────────────────────────────── */}
          <div className="flex-1 flex flex-col overflow-hidden bg-[#03142d]">
            {rightContent}
          </div>

          {/* ── Confirm Delete Overlay ────────────────────────────────── */}
          {confirmDeleteId && (
            <ConfirmDeleteDialog
              label={fns.find(f => f.id === confirmDeleteId)?.name ?? '(未命名)'}
              onConfirm={() => handleDelete(confirmDeleteId)}
              onCancel={() => setConfirmDeleteId(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── 模块管理弹窗（全新设计）──────────────────────────────────────────────
function ModuleManager({
  open, onClose, modules, onChange, onInsert,
}: {
  open: boolean; onClose: () => void;
  modules: CustomModule[];
  onChange: (next: CustomModule[]) => void;
  onInsert: (snippet: string) => void;
}) {
  const [selectedModId, setSelectedModId] = useState<string | null>(null);
  const [hoveredModId, setHoveredModId] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importName, setImportName] = useState('');
  const [importCode, setImportCode] = useState('// 模块代码\nexport function hello() {\n  return "world";\n}');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const selectedMod = modules.find(m => m.id === selectedModId) ?? null;

  const handleSaveImport = () => {
    if (!importName.trim()) return;
    const newMod: CustomModule = { id: 'mod-' + Date.now(), name: importName.trim(), code: importCode };
    onChange([...modules, newMod]);
    setSelectedModId(newMod.id);
    setIsImporting(false);
    setImportName('');
    setImportCode('// 模块代码\nexport function hello() {\n  return "world";\n}');
  };

  const handleExport = (mod: CustomModule) => {
    const data = JSON.stringify({ name: mod.name, code: mod.code }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${mod.name}.json`;
    a.click();
  };

  const handleFileImport = (file: File) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result));
        if (parsed.name && parsed.code) {
          setImportName(parsed.name);
          setImportCode(parsed.code);
        } else if (Array.isArray(parsed)) {
          const added = parsed.map((p: any) => ({ id: 'mod-' + Date.now() + Math.random(), name: p.name || 'module', code: p.code || '' }));
          onChange([...modules, ...added]);
        }
      } catch { alert('JSON 格式错误'); }
    };
    r.readAsText(file);
  };

  const handleDelete = (id: string) => {
    onChange(modules.filter(m => m.id !== id));
    if (selectedModId === id) setSelectedModId(null);
    setConfirmDeleteId(null);
  };

  // ─── Right panel ─────────────────────────────────────────────────────────
  let rightContent: React.ReactNode;
  if (isImporting) {
    rightContent = (
      <div className="flex-1 overflow-y-auto p-4">
        <div className="text-xs text-[#a5e075] font-semibold mb-4 flex items-center gap-2">
          <Upload className="w-3.5 h-3.5" />导入模块
        </div>
        <div className="space-y-3 text-[11px]">
          <div>
            <div className="text-[#4a6a96] mb-1">模块名称</div>
            <input
              value={importName}
              onChange={e => setImportName(e.target.value)}
              placeholder="myModule"
              autoFocus
              className="w-full h-7 px-2 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono outline-none focus:border-[#a5e075] placeholder:text-[#4a6a96]"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[#4a6a96]">模块内容</span>
              <button
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1 text-[10px] text-[#4a9eff] hover:text-[#c8dcf8]"
              ><Upload className="w-2.5 h-2.5" />从文件导入</button>
            </div>
            <input ref={fileRef} type="file" accept=".json,.js,.ts" className="hidden"
              onChange={e => e.target.files?.[0] && handleFileImport(e.target.files[0])} />
            <textarea
              value={importCode}
              onChange={e => setImportCode(e.target.value)}
              rows={10}
              className="w-full px-2 py-1.5 bg-[#071629] border border-[#1a3a6e] rounded text-[#c8dcf8] font-mono text-[11px] outline-none focus:border-[#a5e075] resize-none leading-[18px]"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSaveImport}
              disabled={!importName.trim()}
              className="flex items-center gap-1 px-3 h-7 rounded text-[11px] text-white bg-gradient-to-r from-[#1c7a2e] to-[#22a83a] disabled:opacity-40 disabled:cursor-not-allowed"
            ><CheckCircle2 className="w-3 h-3" />保存</button>
            <button
              onClick={() => setIsImporting(false)}
              className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#4a9eff]"
            >取消</button>
          </div>
        </div>
      </div>
    );
  } else if (selectedMod) {
    rightContent = (
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[#1a3a6e] bg-[#071629]">
          <div className="flex items-center gap-2">
            <Package className="w-3.5 h-3.5 text-[#a5e075]" />
            <span className="text-[11px] text-[#c8dcf8] font-mono font-semibold">{selectedMod.name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onInsert(`import ${selectedMod.name} from './${selectedMod.name}';`)}
              className="px-2 h-6 rounded text-[10px] text-[#ffd76b] border border-[#ffd76b]/40 hover:bg-[#ffd76b]/10"
            >插入引用</button>
            <button
              onClick={() => handleExport(selectedMod)}
              className="flex items-center gap-1 px-2 h-6 rounded text-[10px] text-[#4a9eff] border border-[#4a9eff]/40 hover:bg-[#4a9eff]/10"
            ><Download className="w-2.5 h-2.5" />导出</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-[11px]">
          <div>
            <div className="text-[#4a6a96] mb-1">模块名称</div>
            <div className="text-[#a5e075] font-mono bg-[#071629] rounded px-2 py-1">{selectedMod.name}</div>
          </div>
          <div>
            <div className="text-[#4a6a96] mb-1">模块内容</div>
            <pre className="text-[#c8dcf8] font-mono text-[11px] bg-[#071629] rounded px-3 py-2 leading-[18px] whitespace-pre-wrap break-words min-h-[120px]">{selectedMod.code}</pre>
          </div>
        </div>
      </div>
    );
  } else {
    rightContent = (
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        <Package className="w-8 h-8 text-[#1a3a6e]" />
        <div className="text-[11px] text-[#4a6a96]">从左侧选择模块，或点击导入图标导入</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[210] bg-black/70 flex items-center justify-center p-4">
      <div className="w-[720px] bg-[#03142d] border border-[#1a3a6e] rounded-xl shadow-2xl flex flex-col overflow-hidden" style={{ height: '78vh' }}>
        {/* Modal Header */}
        <div className="h-10 shrink-0 flex items-center justify-between px-4 bg-[#0a1830] border-b border-[#1a3a6e]">
          <div className="flex items-center gap-2 text-[#e8f4ff]">
            <Package className="w-4 h-4 text-[#a5e075]" />
            <span className="text-sm font-medium">模块管理</span>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded text-[#8ba8c8] hover:text-[#ef4444] hover:bg-[#ef4444]/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* ── Left List ──────────────────────────────────────────────── */}
          <div className="w-52 shrink-0 border-r border-[#1a3a6e] flex flex-col overflow-hidden bg-[#071629]">
            {/* List header */}
            <div className="h-9 shrink-0 flex items-center px-3 bg-[#0a1830] border-b border-[#1a3a6e]">
              <span className="text-[11px] text-[#8ba8c8] flex-1 font-medium">模块列表</span>
              <button
                onClick={() => { setIsImporting(true); setSelectedModId(null); }}
                className={`w-6 h-6 flex items-center justify-center rounded text-[#a5e075] hover:bg-[#a5e075]/10 ${isImporting ? 'bg-[#a5e075]/10' : ''}`}
                title="导入模块"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Module list */}
            <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
              {modules.length === 0 && (
                <div className="px-3 py-6 text-center">
                  <Package className="w-6 h-6 text-[#1a3a6e] mx-auto mb-2" />
                  <div className="text-[10px] text-[#4a6a96]">点击↑导入模块</div>
                </div>
              )}
              {modules.map(mod => (
                <div
                  key={mod.id}
                  onMouseEnter={() => setHoveredModId(mod.id)}
                  onMouseLeave={() => setHoveredModId(null)}
                  onClick={() => { setSelectedModId(mod.id); setIsImporting(false); }}
                  className={`flex items-center px-3 py-1.5 cursor-pointer border-l-2 transition-colors ${
                    selectedModId === mod.id
                      ? 'border-[#a5e075] bg-[#0a1830] text-[#a5e075]'
                      : 'border-transparent hover:bg-[#0a1830]/50 text-[#8ba8c8] hover:text-[#c8dcf8]'
                  }`}
                >
                  <FileText className="w-3 h-3 shrink-0 mr-2 opacity-60" />
                  <span className="flex-1 text-[11px] font-mono truncate">{mod.name}</span>
                  {hoveredModId === mod.id && (
                    <button
                      onClick={e => { e.stopPropagation(); setConfirmDeleteId(mod.id); }}
                      className="shrink-0 w-5 h-5 flex items-center justify-center rounded text-[#4a6a96] hover:text-[#ef4444] hover:bg-[#ef4444]/10"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── Right Content ─────────────────────────────────────────── */}
          <div className="flex-1 flex flex-col overflow-hidden bg-[#03142d]">
            {rightContent}
          </div>

          {/* ── Confirm Delete Overlay ────────────────────────────────── */}
          {confirmDeleteId && (
            <ConfirmDeleteDialog
              label={modules.find(m => m.id === confirmDeleteId)?.name ?? '(未命名)'}
              onConfirm={() => handleDelete(confirmDeleteId)}
              onCancel={() => setConfirmDeleteId(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────
export function ScriptEditorModal({ open, onClose, initialCode, elementName, onSave }: ScriptEditorModalProps) {
  const [code, setCode] = useState(initialCode ?? DEFAULT_CODE);
  const [bottomTab, setBottomTab] = useState<'console'|'breakpoints'|'errors'|'test'>('console');
  const [breakpoints, setBreakpoints] = useState<Set<number>>(new Set());
  const [logs, setLogs] = useState<{ kind: 'log'|'error'|'warn'|'info'; text: string }[]>([
    { kind: 'info', text: '> 脚本环境就绪 (ECMAScript 2022, sandbox)' }
  ]);
  const [vars, setVars] = useState<{ name: string; value: string }[]>([]);
  const [isDebugging, setIsDebugging] = useState(false);
  const [currentDebugLine, setCurrentDebugLine] = useState<number | null>(null);
  const [autocomplete, setAutocomplete] = useState<{ items: string[]; pos: { x: number; y: number } } | null>(null);
  const [leftCollapsed, setLeftCollapsed] = useState<Record<string, boolean>>({});
  const [rightCollapsed, setRightCollapsed] = useState<Record<string, boolean>>({});
  const [selectedApi, setSelectedApi] = useState<ApiItem | null>(null);
  const [hoveredApi, setHoveredApi] = useState<string | null>(null);
  const [hoveredErrorLine, setHoveredErrorLine] = useState<number | null>(null);
  // Function library state
  const [fnCategories, setFnCategories] = useState<FunctionCategory[]>([]);
  const [customFns, setCustomFns] = useState<CustomFunction[]>([]);
  // Module library state
  const [customMods, setCustomMods] = useState<CustomModule[]>([]);
  const [fnManagerOpen, setFnManagerOpen] = useState(false);
  const [modManagerOpen, setModManagerOpen] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (open && initialCode !== undefined) setCode(initialCode); }, [open, initialCode]);

  const lines = code.split('\n');
  const errors = useMemo(() => lint(code), [code]);
  const errorByLine = useMemo(() => {
    const m = new Map<number, LintError[]>();
    errors.forEach(e => { if (!m.has(e.line)) m.set(e.line, []); m.get(e.line)!.push(e); });
    return m;
  }, [errors]);

  if (!open) return null;

  const append = (kind: 'log'|'error'|'warn'|'info', text: string) =>
    setLogs(p => [...p, { kind, text }]);

  const insertAtCursor = (text: string) => {
    const ta = taRef.current;
    if (!ta) { setCode(c => c + text); return; }
    const s = ta.selectionStart, e = ta.selectionEnd;
    const next = code.slice(0, s) + text + code.slice(e);
    setCode(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = s + text.length;
    });
  };

  const runScript = () => {
    setLogs([{ kind: 'info', text: '> 执行脚本...' }]);
    setVars([]);
    if (errors.filter(e=>e.severity==='error').length) {
      append('error', `语法检查失败: ${errors.map(e=>`L${e.line} ${e.msg}`).join('; ')}`);
      setBottomTab('errors');
      return;
    }
    const captured: { name: string; value: string }[] = [];
    const sandbox = {
      console: {
        log: (...a: any[]) => append('log', a.map(formatVal).join(' ')),
        error: (...a: any[]) => append('error', a.map(formatVal).join(' ')),
        warn: (...a: any[]) => append('warn', a.map(formatVal).join(' ')),
        info: (...a: any[]) => append('info', a.map(formatVal).join(' ')),
      },
      twin: {
        on: (e: string) => append('info', `[twin] 监听 "${e}"`),
        emit: (e: string, p: any) => append('info', `[twin] emit "${e}" ${formatVal(p)}`),
        alert: (m: string) => append('warn', `[twin] alert: ${m}`),
        navigate: (id: string) => append('info', `[twin] navigate -> ${id}`),
      },
      api: {
        request: async (u: string) => { append('info', `[api] GET ${u}`); return { ok: true }; },
        subscribe: (t: string) => append('info', `[api] subscribe "${t}"`),
        notify: (p: any) => append('info', `[api] notify ${formatVal(p)}`),
      },
      data: {
        read: (p: string) => { const v = Math.round(Math.random()*200); append('log',`[data] read ${p} = ${v}`); return v; },
        write: (p: string, v: any) => append('log', `[data] write ${p} = ${formatVal(v)}`),
        watch: (p: string) => append('info', `[data] watch ${p}`),
      },
      element: {
        setStyle: (s: any) => append('log', `[element] setStyle ${formatVal(s)}`),
        getProp: (n: string) => { append('log', `[element] getProp ${n}`); return null; },
        show: () => append('log', `[element] show`),
        hide: () => append('log', `[element] hide`),
      },
      event: { type: 'click', target: { id: 'el-0' } },
      __capture: (name: string, value: any) => captured.push({ name, value: formatVal(value) }),
    };
    try {
      const args = Object.keys(sandbox);
      const vals = Object.values(sandbox);
      const annotated = code.replace(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]+);?/gm,
        (m, name) => `${m}\n__capture('${name}', ${name});`);
      const fn = new Function(...args, '"use strict";\n' + annotated);
      fn(...vals);
      setVars(captured);
      append('info', '> 执行完成');
    } catch (err: any) {
      append('error', `运行错误: ${err.message}`);
    }
  };

  const debugScript = () => {
    setIsDebugging(false);
    setCurrentDebugLine(null);
    setVars([]);
    if (breakpoints.size === 0) { append('warn', '> 未设置断点，请先点击行号添加断点'); return; }
    const sorted = Array.from(breakpoints).sort((a, b) => a - b);
    const first = sorted[0];
    setIsDebugging(true);
    setCurrentDebugLine(first);
    setBottomTab('breakpoints');
    append('info', `> 调试模式启动，停在第 ${first} 行`);
    setVars([
      { name: 'e', value: '{ type: "click", target: { id: "el-0" } }' },
      { name: 'value', value: String(Math.round(Math.random() * 200)) },
    ]);
  };

  const jumpNextBreakpoint = () => {
    if (!isDebugging) { append('warn', '> 请先点击「调试」启动调试模式'); return; }
    const sorted = Array.from(breakpoints).sort((a, b) => a - b);
    const idx = sorted.findIndex(l => l === currentDebugLine);
    if (idx === -1 || idx >= sorted.length - 1) {
      setIsDebugging(false); setCurrentDebugLine(null); setVars([]);
      append('info', '> 调试完成，所有断点已通过');
      return;
    }
    const next = sorted[idx + 1];
    setCurrentDebugLine(next);
    append('info', `> 跳到断点 第 ${next} 行`);
    setVars([
      { name: 'e', value: '{ type: "click", target: { id: "el-0" } }' },
      { name: 'value', value: String(Math.round(Math.random() * 200)) },
      { name: '__line__', value: String(next) },
    ]);
  };

  const testScript = () => {
    append('info', '> 运行测试用例...');
    const tests = [
      { name: '语法检查', pass: errors.filter(e=>e.severity==='error').length === 0 },
      { name: '入口函数定义', pass: /\bfunction\s+\w+|=>\s*{/.test(code) },
      { name: 'API 引用', pass: /(twin|api|data|element)\./.test(code) },
    ];
    tests.forEach(t => append(t.pass ? 'log' : 'error', `[${t.pass ? '通过' : '失败'}] ${t.name}`));
  };

  const toggleBreak = (line: number) => {
    setBreakpoints(p => { const n = new Set(p); n.has(line) ? n.delete(line) : n.add(line); return n; });
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget; const s = ta.selectionStart; const en = ta.selectionEnd;
      const next = code.slice(0, s) + '  ' + code.slice(en);
      setCode(next);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 2; });
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runScript(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); onSave?.(code); append('info','> 已保存'); }
    if (e.key === 'Escape') setAutocomplete(null);
  };

  const toggleLeftGroup = (key: string) => setLeftCollapsed(p => ({ ...p, [key]: !p[key] }));
  const toggleRightGroup = (key: string) => setRightCollapsed(p => ({ ...p, [key]: !p[key] }));

  // Build fn library including custom functions grouped by category
  const fnLibraryWithCustom = [
    ...FUNCTION_LIBRARY,
    ...fnCategories.map(cat => ({
      category: cat.name,
      items: customFns.filter(f => f.categoryId === cat.id).map(f => `${f.name}(${f.params})`),
    })).filter(g => g.items.length > 0),
  ];
  const modLibraryWithCustom = [
    ...MODULE_LIBRARY_DEFAULT,
    ...(customMods.length ? [{ category: '自定义', items: customMods.map(m => m.name) }] : []),
  ];

  return (
    <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-[1300px] h-[780px] max-w-full max-h-full bg-[#03142d] border border-[#1a3a6e] rounded-lg shadow-2xl flex flex-col overflow-hidden">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="h-11 shrink-0 flex items-center justify-between px-4 bg-[#0a1830] border-b border-[#1a3a6e]">
          <div className="flex items-center gap-2 text-[#e8f4ff]">
            <FileCode2 className="w-4 h-4 text-[#4a9eff]"/>
            <span className="text-sm">脚本编辑器</span>
            {elementName && <span className="text-xs text-[#4a6a96]">- {elementName}</span>}
            <span className="ml-3 px-1.5 py-0.5 rounded text-[10px] bg-[#1677ff]/15 text-[#4a9eff] border border-[#1677ff]/30">JavaScript ES2022</span>
            {isDebugging && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30 animate-pulse">
                ● 调试中 · 第 {currentDebugLine} 行
              </span>
            )}
            {errors.length > 0 && (
              <button
                onClick={() => setBottomTab('errors')}
                className="px-1.5 py-0.5 rounded text-[10px] bg-[#ef4444]/15 text-[#ef4444] border border-[#ef4444]/30 flex items-center gap-1 hover:bg-[#ef4444]/25"
              >
                <AlertTriangle className="w-3 h-3"/>{errors.length} 个问题
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={runScript} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90">
              <Play className="w-3 h-3"/>运行
            </button>
            <button onClick={debugScript} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
              <Bug className="w-3 h-3"/>调试
            </button>
            <button
              onClick={jumpNextBreakpoint}
              className={`flex items-center gap-1 px-2.5 h-7 rounded text-xs border transition-all ${
                isDebugging
                  ? 'text-[#ffd76b] border-[#ffd76b]/40 hover:border-[#ffd76b] bg-[#ffd76b]/5'
                  : 'text-[#4a6a96] border-[#1a3a6e] cursor-not-allowed opacity-50'
              }`}
              title="跳到下一个断点 (F8)"
            >
              <FastForward className="w-3 h-3"/>下一断点
            </button>
            <button onClick={testScript} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
              <FlaskConical className="w-3 h-3"/>测试
            </button>
            <button onClick={()=>{onSave?.(code); append('info','> 已保存');}} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
              <Save className="w-3 h-3"/>保存
            </button>
            <button onClick={onClose} className="ml-2 w-7 h-7 flex items-center justify-center rounded text-[#8ba8c8] hover:text-[#ef4444] hover:bg-[#ef4444]/10">
              <X className="w-4 h-4"/>
            </button>
          </div>
        </div>

        {/* ── Body ───────────────────────────────────────────────────────── */}
        <div className="flex-1 flex overflow-hidden">

          {/* ── Left Panel: 函数库 + 模块库 ──────────────────────────────── */}
          <div className="w-48 shrink-0 bg-[#071629] border-r border-[#1a3a6e] flex flex-col overflow-hidden">
            {/* 上半：函数库 */}
            <div className="flex-1 flex flex-col overflow-hidden border-b border-[#1a3a6e]">
              <div className="shrink-0 px-3 py-2 flex items-center gap-1.5 bg-[#0a1830] border-b border-[#1a3a6e]">
                <FunctionSquare className="w-3 h-3 text-[#4a9eff]"/>
                <span className="text-[10px] tracking-wider text-[#8ba8c8] flex-1">函数库</span>
                <button
                  onClick={() => setFnManagerOpen(true)}
                  className="text-[#4a9eff] hover:text-white"
                  title="函数管理"
                ><Edit3 className="w-3 h-3"/></button>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
                {fnLibraryWithCustom.map(group => {
                  const key = 'fn-' + group.category;
                  const collapsed = leftCollapsed[key];
                  return (
                    <div key={key}>
                      <button
                        onClick={() => toggleLeftGroup(key)}
                        className="w-full flex items-center gap-1 px-2 py-1 text-[10px] text-[#4a6a96] hover:text-[#8ba8c8] select-none"
                      >
                        {collapsed ? <ChevronRight className="w-2.5 h-2.5 shrink-0"/> : <ChevronDown className="w-2.5 h-2.5 shrink-0"/>}
                        <span className="tracking-wide">{group.category}</span>
                      </button>
                      {!collapsed && group.items.map(fn => (
                        <div
                          key={fn}
                          className="flex items-center gap-1 pl-5 pr-2 py-0.5 text-[11px] text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#0a1830] cursor-pointer font-mono truncate"
                          title={fn}
                          onClick={() => insertAtCursor(fn)}
                        >
                          {fn}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 下半：模块库 */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="shrink-0 px-3 py-2 flex items-center gap-1.5 bg-[#0a1830] border-b border-[#1a3a6e]">
                <Package className="w-3 h-3 text-[#a5e075]"/>
                <span className="text-[10px] tracking-wider text-[#8ba8c8] flex-1">模块库</span>
                <button
                  onClick={() => setModManagerOpen(true)}
                  className="text-[#a5e075] hover:text-white"
                  title="模块管理（导入/导出）"
                ><Edit3 className="w-3 h-3"/></button>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
                {modLibraryWithCustom.map(group => {
                  const key = 'mod-' + group.category;
                  const collapsed = leftCollapsed[key];
                  return (
                    <div key={key}>
                      <button
                        onClick={() => toggleLeftGroup(key)}
                        className="w-full flex items-center gap-1 px-2 py-1 text-[10px] text-[#4a6a96] hover:text-[#8ba8c8] select-none"
                      >
                        {collapsed ? <ChevronRight className="w-2.5 h-2.5 shrink-0"/> : <ChevronDown className="w-2.5 h-2.5 shrink-0"/>}
                        <span className="tracking-wide">{group.category}</span>
                      </button>
                      {!collapsed && group.items.map(mod => (
                        <div
                          key={mod}
                          className="flex items-center gap-1.5 pl-5 pr-2 py-0.5 text-[11px] text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#0a1830] cursor-pointer font-mono truncate"
                          onClick={() => insertAtCursor(mod)}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#a5e075]/60 shrink-0"/>
                          {mod}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Center: editor + bottom panel ─────────────────────────────── */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 flex overflow-hidden relative bg-[#03142d]">
              {/* Gutter */}
              <div className="w-12 shrink-0 bg-[#071629] border-r border-[#1a3a6e] py-3 select-none overflow-hidden font-mono text-[12px] leading-[18px] relative">
                {lines.map((_, i) => {
                  const ln = i + 1;
                  const hasBreak = breakpoints.has(ln);
                  const isCurrentDebug = isDebugging && currentDebugLine === ln;
                  const errLine = errorByLine.get(ln);
                  return (
                    <div
                      key={i}
                      onClick={() => toggleBreak(ln)}
                      onMouseEnter={() => errLine && setHoveredErrorLine(ln)}
                      onMouseLeave={() => setHoveredErrorLine(null)}
                      className={`flex items-center justify-end pr-1.5 gap-1 cursor-pointer group relative ${isCurrentDebug ? 'bg-[#ffd76b]/10' : errLine ? 'bg-[#ef4444]/5 hover:bg-[#ef4444]/10' : 'hover:bg-[#0a1830]'}`}
                    >
                      {isCurrentDebug ? (
                        <span className="w-2.5 h-2.5 inline-flex items-center justify-center text-[#ffd76b]">▶</span>
                      ) : errLine && errLine.some(e=>e.severity==='error') ? (
                        <span className="w-3 h-3 inline-flex items-center justify-center rounded-full bg-[#ef4444] text-white text-[8px] font-bold shadow-[0_0_4px_rgba(239,68,68,0.6)]">!</span>
                      ) : errLine ? (
                        <AlertTriangle className="w-3 h-3 text-[#eab308] fill-[#eab308]/30"/>
                      ) : hasBreak ? (
                        <CircleDot className="w-2.5 h-2.5 text-[#ef4444]"/>
                      ) : (
                        <span className="w-2.5 h-2.5 inline-block rounded-full opacity-0 group-hover:opacity-50 bg-[#ef4444]/40"/>
                      )}
                      <span className={
                        isCurrentDebug ? 'text-[#ffd76b]' :
                        errLine ? 'text-[#ef4444]' : 'text-[#4a6a96]'
                      }>{ln}</span>
                    </div>
                  );
                })}
                {/* 错误悬浮提示 */}
                {hoveredErrorLine !== null && errorByLine.get(hoveredErrorLine) && (
                  <div
                    className="absolute left-12 z-30 ml-1 w-72 bg-[#0a1830] border border-[#ef4444]/40 rounded shadow-2xl px-3 py-2 pointer-events-none"
                    style={{ top: (hoveredErrorLine - 1) * 18 + 12 }}
                  >
                    {errorByLine.get(hoveredErrorLine)!.map((er, i) => (
                      <div key={i} className="text-[11px] mb-1 last:mb-0">
                        <div className="flex items-center gap-1 text-[#ef4444]">
                          <AlertTriangle className="w-3 h-3"/>
                          <span>{er.severity === 'error' ? '错误' : '警告'} · 第 {er.line} 行</span>
                        </div>
                        <div className="text-[#c8dcf8] mt-0.5">{er.msg}</div>
                        {er.hint && <div className="text-[#a5e075] text-[10px] mt-0.5">💡 {er.hint}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Code area */}
              <div className="flex-1 relative overflow-auto">
                <pre
                  aria-hidden
                  className="absolute inset-0 m-0 p-3 font-mono text-[12px] leading-[18px] whitespace-pre-wrap break-words pointer-events-none text-[#e8f4ff]"
                  dangerouslySetInnerHTML={{ __html: highlight(code) + '\n' }}
                />
                {/* 错误波浪下划线层 */}
                <div className="absolute inset-0 m-0 p-3 font-mono text-[12px] leading-[18px] pointer-events-none">
                  {errors.map((er, idx) => {
                    const lineText = lines[er.line - 1] ?? '';
                    const leadingSpaces = lineText.length - lineText.trimStart().length;
                    const trimmedLen = lineText.trim().length || 1;
                    const charW = 7.225;
                    const color = er.severity === 'error' ? '%23ef4444' : '%23eab308';
                    const wave = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 6 3' width='6' height='3'><path d='M0 2 Q 1.5 0 3 2 T 6 2' stroke='${color}' stroke-width='0.8' fill='none'/></svg>")`;
                    return (
                      <div
                        key={idx}
                        style={{
                          position: 'absolute',
                          top: (er.line - 1) * 18 + 12 + 16,
                          left: 12 + leadingSpaces * charW,
                          width: trimmedLen * charW,
                          height: 3,
                          backgroundImage: wave,
                          backgroundRepeat: 'repeat-x',
                          backgroundPosition: 'left bottom',
                        }}
                      />
                    );
                  })}
                </div>
                <textarea
                  ref={taRef}
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  onKeyDown={onKey}
                  spellCheck={false}
                  className="absolute inset-0 w-full h-full resize-none p-3 bg-transparent text-transparent caret-[#4a9eff] font-mono text-[12px] leading-[18px] outline-none whitespace-pre-wrap break-words selection:bg-[#1677ff]/30"
                />
                {autocomplete && (
                  <div className="absolute top-3 right-3 w-48 bg-[#0a1830] border border-[#1a3a6e] rounded shadow-xl z-10">
                    <div className="text-[10px] text-[#4a6a96] px-2 py-1 border-b border-[#1a3a6e]">自动补全</div>
                    {autocomplete.items.map(it => (
                      <div key={it} className="px-2 py-1 text-xs text-[#c8dcf8] hover:bg-[#1677ff]/20 hover:text-[#4a9eff] cursor-pointer"
                        onClick={() => { insertAtCursor(it); setAutocomplete(null); }}>
                        {it}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ── Bottom Panel ─────────────────────────────────────────────── */}
            <div className="h-52 shrink-0 border-t border-[#1a3a6e] flex flex-col bg-[#071629]">
              <div className="flex border-b border-[#1a3a6e] shrink-0">
                {([
                  { k: 'console', l: '控制台', i: Terminal },
                  { k: 'breakpoints', l: `断点 & 变量${breakpoints.size ? ` (${breakpoints.size})` : ''}`, i: CircleDot },
                  { k: 'errors', l: `错误提示${errors.length?` (${errors.length})`:''}`, i: AlertTriangle },
                  { k: 'test', l: '测试', i: FlaskConical },
                ] as const).map(t => (
                  <button key={t.k} onClick={() => setBottomTab(t.k)}
                    className={`flex items-center gap-1.5 px-3 h-8 text-[11px] transition-all ${bottomTab===t.k?'text-[#4a9eff] border-b-2 border-[#1677ff] bg-[#0a1830]':'text-[#8ba8c8] hover:text-[#c8dcf8]'} ${t.k==='errors' && errors.length?'text-[#ef4444]':''}`}>
                    <t.i className="w-3 h-3"/>{t.l}
                  </button>
                ))}
                <div className="flex-1"/>
                {bottomTab==='console' && (
                  <button onClick={()=>setLogs([])} className="px-3 h-8 text-[11px] text-[#4a6a96] hover:text-[#ef4444]">清空</button>
                )}
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin px-3 py-2 font-mono text-[11px] leading-[18px]">

                {/* 控制台 */}
                {bottomTab==='console' && logs.map((l,i)=>(
                  <div key={i} className={
                    l.kind==='error'?'text-[#ef4444]':
                    l.kind==='warn'?'text-[#eab308]':
                    l.kind==='info'?'text-[#4a9eff]':'text-[#c8dcf8]'
                  }>{l.text}</div>
                ))}

                {/* 断点 & 变量 */}
                {bottomTab==='breakpoints' && (
                  <div className="space-y-0.5">
                    {breakpoints.size === 0 ? (
                      <div className="text-[#4a6a96]">点击行号添加断点，然后点击「调试」启动</div>
                    ) : Array.from(breakpoints).sort((a,b)=>a-b).map(ln => {
                      const isCurrent = isDebugging && currentDebugLine === ln;
                      return (
                        <div key={ln} className={`rounded border ${isCurrent ? 'border-[#ffd76b]/40 bg-[#ffd76b]/5' : 'border-[#1a3a6e] bg-[#03142d]/40'}`}>
                          <div className="flex items-center gap-2 px-2 py-1">
                            {isCurrent
                              ? <span className="text-[#ffd76b] text-[10px]">▶</span>
                              : <CircleDot className="w-3 h-3 text-[#ef4444] shrink-0"/>
                            }
                            <span className={`${isCurrent ? 'text-[#ffd76b]' : 'text-[#c8dcf8]'}`}>第 {ln} 行</span>
                            <span className="text-[#4a6a96] flex-1 truncate">{lines[ln-1]?.trim().slice(0, 60)}</span>
                            {!isCurrent && (
                              <button onClick={()=>toggleBreak(ln)} className="text-[#4a6a96] hover:text-[#ef4444] text-[10px]">移除</button>
                            )}
                          </div>
                          {isCurrent && vars.length > 0 && (
                            <div className="border-t border-[#ffd76b]/20 px-2 py-1">
                              <div className="text-[10px] text-[#ffd76b]/60 mb-1 flex items-center gap-1">
                                <Info className="w-2.5 h-2.5"/>变量快照
                              </div>
                              <table className="w-full text-[10px]">
                                <thead>
                                  <tr className="text-[#4a6a96]">
                                    <th className="text-left pb-0.5 w-1/3">名称</th>
                                    <th className="text-left pb-0.5">值</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {vars.map(v => (
                                    <tr key={v.name} className="border-t border-[#1a3a6e]/50">
                                      <td className="py-0.5 text-[#4a9eff]">{v.name}</td>
                                      <td className="text-[#a5e075] font-mono break-all">{v.value}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 错误提示 */}
                {bottomTab==='errors' && (
                  <div className="space-y-1">
                    {errors.length === 0 ? (
                      <div className="flex items-center gap-1.5 text-[#a5e075]">
                        <span>✓ 代码无错误</span>
                      </div>
                    ) : errors.map((er, i) => (
                      <div key={i} className={`rounded border px-2 py-1.5 ${er.severity==='error'?'border-[#ef4444]/40 bg-[#ef4444]/5':'border-[#eab308]/40 bg-[#eab308]/5'}`}>
                        <div className="flex items-center gap-2">
                          <AlertTriangle className={`w-3 h-3 shrink-0 ${er.severity==='error'?'text-[#ef4444]':'text-[#eab308]'}`}/>
                          <span className={`${er.severity==='error'?'text-[#ef4444]':'text-[#eab308]'} text-[10px] font-medium`}>
                            {er.severity==='error'?'错误':'警告'}
                          </span>
                          <span className="text-[#4a6a96] text-[10px]">第 {er.line} 行{er.col?` 列 ${er.col}`:''}</span>
                          <span className="text-[#c8dcf8] flex-1">{er.msg}</span>
                        </div>
                        {er.hint && (
                          <div className="ml-5 mt-0.5 text-[10px] text-[#a5e075] flex items-center gap-1">
                            <Lightbulb className="w-3 h-3"/>建议: {er.hint}
                          </div>
                        )}
                        <div className="ml-5 mt-0.5 text-[10px] text-[#4a6a96] font-mono truncate">
                          → {lines[er.line-1]?.trim().slice(0, 80) || '(空行)'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 测试 */}
                {bottomTab==='test' && (
                  <div className="space-y-1 text-[#c8dcf8]">
                    <div className="text-[#4a6a96]">点击顶部「测试」按钮运行内置用例：语法检查 / 入口函数 / API 引用。</div>
                    <div className="text-[#4a6a96]">在脚本中使用 console.assert(cond, msg) 编写自定义断言。</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Right Panel: 数字孪生工具 API ─────────────────────────────── */}
          <div className="w-64 shrink-0 bg-[#071629] border-l border-[#1a3a6e] flex flex-col overflow-hidden relative">
            {selectedApi && (
              <ApiDetail
                item={selectedApi}
                onClose={() => setSelectedApi(null)}
                onUse={() => { insertAtCursor(selectedApi.snippet); setSelectedApi(null); }}
              />
            )}
            <div className="shrink-0 px-3 py-2 flex items-center gap-1.5 bg-[#0a1830] border-b border-[#1a3a6e]">
              <Cpu className="w-3 h-3 text-[#a5e075]"/>
              <span className="text-[10px] tracking-wider text-[#8ba8c8]">数字孪生工具 API</span>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
              {TWIN_API_GROUPS.map(group => {
                const key = 'api-' + group.category;
                const collapsed = rightCollapsed[key];
                return (
                  <div key={key}>
                    <button
                      onClick={() => toggleRightGroup(key)}
                      className="w-full flex items-center gap-1 px-2 py-1.5 text-[10px] text-[#8ba8c8] hover:text-[#c8dcf8] select-none bg-[#0a1830]/40"
                    >
                      {collapsed ? <ChevronRight className="w-2.5 h-2.5 shrink-0"/> : <ChevronDown className="w-2.5 h-2.5 shrink-0"/>}
                      <span className="tracking-wide flex-1 text-left">{group.category}</span>
                      <span className="text-[9px] text-[#4a6a96]">{group.items.length}</span>
                    </button>
                    {!collapsed && group.items.map(api => {
                      const hovered = hoveredApi === api.url;
                      return (
                        <div
                          key={api.url}
                          onMouseEnter={() => setHoveredApi(api.url)}
                          onMouseLeave={() => setHoveredApi(null)}
                          onClick={() => setSelectedApi(api)}
                          className="relative pl-5 pr-2 py-1.5 border-b border-[#1a3a6e]/30 hover:bg-[#0a1830] cursor-pointer group"
                        >
                          <div className="flex items-center gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="text-[11px] text-[#c8dcf8] group-hover:text-[#a5e075] transition-colors truncate">{api.name}</div>
                              <div className="text-[9px] text-[#4a6a96] font-mono truncate mt-0.5">{api.url}</div>
                            </div>
                            {hovered && (
                              <button
                                onClick={(e) => { e.stopPropagation(); insertAtCursor(api.snippet); }}
                                className="shrink-0 px-2 h-6 rounded text-[10px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90"
                              >使用</button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Status bar ───────────────────────────────────────────────────── */}
        <div className="h-6 shrink-0 flex items-center justify-between px-3 bg-[#0a1830] border-t border-[#1a3a6e] text-[10px] text-[#4a6a96]">
          <div className="flex items-center gap-3">
            <span>行 {lines.length}</span>
            <span>字符 {code.length}</span>
            <span className={errors.length?'text-[#ef4444]':'text-[#a5e075]'}>{errors.length?`${errors.length} 个问题`:'无错误'}</span>
            {isDebugging && <span className="text-[#ffd76b]">调试: 第 {currentDebugLine} 行 · 断点 {breakpoints.size} 个</span>}
          </div>
          <div className="flex items-center gap-3">
            <span>UTF-8</span><span>LF</span><span>JavaScript</span>
          </div>
        </div>
      </div>

      <FunctionManager
        open={fnManagerOpen}
        onClose={() => setFnManagerOpen(false)}
        categories={fnCategories}
        onChangeCategories={setFnCategories}
        fns={customFns}
        onChange={setCustomFns}
        onInsert={(s) => { insertAtCursor(s); setFnManagerOpen(false); }}
      />
      <ModuleManager
        open={modManagerOpen}
        onClose={() => setModManagerOpen(false)}
        modules={customMods}
        onChange={setCustomMods}
        onInsert={(s) => { insertAtCursor(s); setModManagerOpen(false); }}
      />
    </div>
  );
}

function formatVal(v: any): string {
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  if (typeof v === 'string') return `"${v}"`;
  if (typeof v === 'object') { try { return JSON.stringify(v); } catch { return '[object]'; } }
  return String(v);
}

import { useState, useRef, useMemo, useEffect } from 'react';
import {
  Play, Bug, FlaskConical, Save, FileCode2, FolderTree, Terminal,
  ListTree, CircleDot, ChevronRight, ChevronDown, BookOpen, StepForward,
  Plus, Trash2, Search, Package, Zap, FileText, Download, Upload, X,
} from 'lucide-react';

interface ScriptCenterPageProps {
  onToast?: (msg: string, kind?: 'success' | 'warning' | 'error') => void;
}

interface ScriptFile {
  id: string;
  name: string;
  type: 'script' | 'module';
  code: string;
}

const KEYWORDS = ['const','let','var','function','return','if','else','for','while','break','continue','class','new','this','import','export','from','async','await','try','catch','finally','throw','typeof','instanceof','switch','case','default','null','undefined','true','false'];
const BUILTINS = ['console','Math','JSON','Object','Array','String','Number','Boolean','Date','Promise','setTimeout','setInterval','clearTimeout','clearInterval','twin','api','data','event','element','scene','utils'];

const API_DOCS = [
  { ns: 'twin', desc: '平台核心', items: [
    { sig: 'twin.on(event, handler)', desc: '监听平台事件' },
    { sig: 'twin.emit(event, payload)', desc: '触发自定义事件' },
    { sig: 'twin.alert(msg)', desc: '弹出告警提示' },
    { sig: 'twin.navigate(pageId)', desc: '跳转页面' },
    { sig: 'twin.getComponent(id)', desc: '获取组件实例' },
  ]},
  { ns: 'api', desc: '网络请求', items: [
    { sig: 'api.request(url, opts)', desc: 'HTTP 请求' },
    { sig: 'api.subscribe(topic, cb)', desc: '订阅实时数据' },
    { sig: 'api.notify(payload)', desc: '推送通知' },
  ]},
  { ns: 'data', desc: '数据绑定', items: [
    { sig: 'data.read(path)', desc: '读取绑定数据' },
    { sig: 'data.write(path, value)', desc: '写入数据' },
    { sig: 'data.watch(path, cb)', desc: '监听数据变化' },
  ]},
  { ns: 'element', desc: '组件操作', items: [
    { sig: 'element.setStyle(style)', desc: '设置样式' },
    { sig: 'element.getProp(name)', desc: '获取属性' },
    { sig: 'element.show()', desc: '显示组件' },
    { sig: 'element.hide()', desc: '隐藏组件' },
  ]},
  { ns: 'scene', desc: '场景控制', items: [
    { sig: 'scene.cameraTo(pos)', desc: '移动摄像机' },
    { sig: 'scene.highlight(id)', desc: '高亮模型' },
    { sig: 'scene.playAnim(name)', desc: '播放动画' },
  ]},
  { ns: 'utils', desc: '工具函数', items: [
    { sig: 'utils.formatDate(d, fmt)', desc: '日期格式化' },
    { sig: 'utils.debounce(fn, ms)', desc: '防抖' },
    { sig: 'utils.uuid()', desc: '生成唯一 ID' },
  ]},
];

const INITIAL_FILES: ScriptFile[] = [
  {
    id: 's1', name: 'main.js', type: 'script',
    code: `// 主入口脚本 - 处理加气站监控逻辑
import { formatFlow } from './utils.js';

function onPumpClick(e) {
  const flow = data.read('pump.flow');
  const formatted = formatFlow(flow);
  console.log('当前流量:', formatted);
  if (flow > 100) {
    twin.alert('流量超限: ' + formatted);
    api.notify({ level: 'warn', msg: 'flow high' });
    element.setStyle({ fill: '#ff4d4f' });
  }
}

twin.on('click', onPumpClick);
`,
  },
  {
    id: 's2', name: 'utils.js', type: 'module',
    code: `// 工具模块 - 自定义函数库
export function formatFlow(value) {
  return value.toFixed(2) + ' m³/h';
}

export function getStatusColor(level) {
  if (level > 90) return '#ff4d4f';
  if (level > 70) return '#eab308';
  return '#a5e075';
}
`,
  },
  {
    id: 's3', name: 'handlers.js', type: 'script',
    code: `// 事件处理脚本
function onAlarm(payload) {
  console.warn('告警触发:', payload);
  scene.highlight(payload.deviceId);
  api.notify({ level: 'error', msg: payload.msg });
}

twin.on('alarm', onAlarm);
`,
  },
];

function highlight(code: string): string {
  const escape = (s: string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  let html = escape(code);
  html = html.replace(/('[^'\n]*'|"[^"\n]*"|`[^`]*`)/g, m => `<span class="text-[#a5e075]">${m}</span>`);
  html = html.replace(/(\/\/[^\n]*)/g, '<span class="text-[#4a6a96] italic">$1</span>');
  html = html.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="text-[#f0a65d]">$1</span>');
  html = html.replace(new RegExp(`\\b(${KEYWORDS.join('|')})\\b`,'g'), '<span class="text-[#c084fc]">$1</span>');
  html = html.replace(new RegExp(`\\b(${BUILTINS.join('|')})\\b`,'g'), '<span class="text-[#4a9eff]">$1</span>');
  html = html.replace(/\b([A-Za-z_$][\w$]*)(?=\s*\()/g, '<span class="text-[#ffd76b]">$1</span>');
  return html;
}

function lint(code: string) {
  const errors: { line: number; msg: string }[] = [];
  const lines = code.split('\n');
  let braces = 0, parens = 0, brackets = 0;
  lines.forEach((l, i) => {
    for (const c of l) {
      if (c === '{') braces++; else if (c === '}') braces--;
      if (c === '(') parens++; else if (c === ')') parens--;
      if (c === '[') brackets++; else if (c === ']') brackets--;
    }
    if (/\b(funtcion|reutrn|cosnt|conosle)\b/.test(l)) errors.push({ line: i+1, msg: '可能的拼写错误' });
  });
  if (braces !== 0) errors.push({ line: lines.length, msg: `花括号不匹配` });
  if (parens !== 0) errors.push({ line: lines.length, msg: `圆括号不匹配` });
  if (brackets !== 0) errors.push({ line: lines.length, msg: `方括号不匹配` });
  return errors;
}

function formatVal(v: any): string {
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') { try { return JSON.stringify(v); } catch { return String(v); } }
  return String(v);
}

export function ScriptCenterPage({ onToast }: ScriptCenterPageProps) {
  const [files, setFiles] = useState<ScriptFile[]>(INITIAL_FILES);
  const [activeId, setActiveId] = useState<string>(INITIAL_FILES[0].id);
  const [bottomTab, setBottomTab] = useState<'console'|'vars'|'breakpoints'|'test'>('console');
  const [breakpoints, setBreakpoints] = useState<Record<string, Set<number>>>({});
  const [logs, setLogs] = useState<{ kind: 'log'|'error'|'warn'|'info'; text: string }[]>([
    { kind: 'info', text: '> 脚本中心已就绪 (ECMAScript 2022, sandbox)' },
  ]);
  const [vars, setVars] = useState<{ name: string; value: string }[]>([]);
  const [showApi, setShowApi] = useState(true);
  const [expandedNs, setExpandedNs] = useState<Set<string>>(new Set(['twin','api']));
  const [autocomplete, setAutocomplete] = useState<{ items: string[]; pos: { x: number; y: number } } | null>(null);
  const [search, setSearch] = useState('');
  const [tests, setTests] = useState<{ name: string; pass: boolean; msg?: string }[]>([]);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const active = files.find(f => f.id === activeId)!;
  const code = active.code;
  const lines = code.split('\n');
  const errors = useMemo(() => lint(code), [code]);
  const activeBreaks = breakpoints[activeId] ?? new Set<number>();

  const updateCode = (next: string) => {
    setFiles(prev => prev.map(f => f.id === activeId ? { ...f, code: next } : f));
  };

  const append = (kind: 'log'|'error'|'warn'|'info', text: string) =>
    setLogs(p => [...p, { kind, text }]);

  const toggleBreak = (line: number) => {
    setBreakpoints(p => {
      const s = new Set(p[activeId] ?? []);
      s.has(line) ? s.delete(line) : s.add(line);
      return { ...p, [activeId]: s };
    });
  };

  const buildSandbox = () => {
    const captured: { name: string; value: string }[] = [];
    const sandbox: any = {
      console: {
        log: (...a: any[]) => append('log', a.map(formatVal).join(' ')),
        error: (...a: any[]) => append('error', a.map(formatVal).join(' ')),
        warn: (...a: any[]) => append('warn', a.map(formatVal).join(' ')),
        info: (...a: any[]) => append('info', a.map(formatVal).join(' ')),
        assert: (cond: any, msg: string) => { if (!cond) append('error', '断言失败: ' + msg); },
      },
      twin: {
        on: (e: string) => append('info', `[twin] 监听 "${e}"`),
        emit: (e: string, p: any) => append('info', `[twin] emit "${e}" ${formatVal(p)}`),
        alert: (m: string) => append('warn', `[twin] alert: ${m}`),
        navigate: (id: string) => append('info', `[twin] navigate -> ${id}`),
        getComponent: (id: string) => { append('log', `[twin] getComponent ${id}`); return { id }; },
      },
      api: {
        request: async (u: string) => { append('info', `[api] GET ${u}`); return { ok: true }; },
        subscribe: (t: string) => append('info', `[api] subscribe "${t}"`),
        notify: (p: any) => append('info', `[api] notify ${formatVal(p)}`),
      },
      data: {
        read: (p: string) => { const v = Math.round(Math.random()*200); append('log', `[data] read ${p} = ${v}`); return v; },
        write: (p: string, v: any) => append('log', `[data] write ${p} = ${formatVal(v)}`),
        watch: (p: string) => append('info', `[data] watch ${p}`),
      },
      element: {
        setStyle: (s: any) => append('log', `[element] setStyle ${formatVal(s)}`),
        getProp: (n: string) => { append('log', `[element] getProp ${n}`); return null; },
        show: () => append('log', `[element] show`),
        hide: () => append('log', `[element] hide`),
      },
      scene: {
        cameraTo: (p: any) => append('log', `[scene] cameraTo ${formatVal(p)}`),
        highlight: (id: string) => append('log', `[scene] highlight ${id}`),
        playAnim: (n: string) => append('log', `[scene] playAnim ${n}`),
      },
      utils: {
        formatDate: (d: Date, fmt: string) => fmt.replace('YYYY', String((d||new Date()).getFullYear())),
        debounce: (fn: any) => fn,
        uuid: () => Math.random().toString(36).slice(2,10),
      },
      event: { type: 'click', target: { id: 'el-0' } },
      __capture: (name: string, value: any) => captured.push({ name, value: formatVal(value) }),
    };
    return { sandbox, captured };
  };

  const runScript = () => {
    setLogs([{ kind: 'info', text: `> 执行 ${active.name}...` }]);
    setVars([]);
    if (errors.length) { append('error', `语法检查失败: ${errors.map(e=>`L${e.line} ${e.msg}`).join('; ')}`); return; }
    const { sandbox, captured } = buildSandbox();
    try {
      const args = Object.keys(sandbox);
      const vals = Object.values(sandbox);
      // strip ES module syntax for sandbox execution
      const stripped = code
        .replace(/^\s*import\s+[^;]+;?$/gm, m => `// (skipped) ${m.trim()}`)
        .replace(/^\s*export\s+/gm, '');
      const annotated = stripped.replace(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]+);?/gm,
        (m, name) => `${m}\n__capture('${name}', ${name});`);
      const fn = new Function(...args, '"use strict";\n' + annotated);
      fn(...vals);
      setVars(captured);
      append('info', '> 执行完成');
      onToast?.('脚本执行成功', 'success');
    } catch (err: any) {
      append('error', `运行错误: ${err.message}`);
      onToast?.('脚本执行失败: ' + err.message, 'error');
    }
  };

  const debugScript = () => {
    append('info', `> 调试模式启动 (断点: ${activeBreaks.size} 个)`);
    if (activeBreaks.size === 0) append('warn', '未设置断点，建议先点击行号添加');
    runScript();
  };

  const stepRun = () => append('info', '> 单步执行 (模拟): 跳到下一断点');

  const testScript = () => {
    setBottomTab('test');
    const results = [
      { name: '语法检查', pass: errors.length === 0, msg: errors.length ? `${errors.length} 个错误` : '' },
      { name: '入口函数定义', pass: /\bfunction\s+\w+|=>\s*{/.test(code) },
      { name: 'API 引用', pass: /(twin|api|data|element|scene|utils)\./.test(code) },
      { name: '注释覆盖', pass: /\/\//.test(code) },
      { name: '错误处理', pass: /try\s*{|catch/.test(code), msg: '建议添加 try/catch' },
    ];
    setTests(results);
    results.forEach(t => append(t.pass ? 'log' : 'warn', `[${t.pass ? '通过' : '失败'}] ${t.name}${t.msg ? ' - ' + t.msg : ''}`));
    onToast?.(`测试完成: ${results.filter(r=>r.pass).length}/${results.length} 通过`, 'success');
  };

  const saveAll = () => {
    onToast?.(`已保存 ${files.length} 个脚本文件`, 'success');
    append('info', '> 已保存全部脚本');
  };

  const addFile = (type: 'script' | 'module') => {
    const id = 'f' + Date.now();
    const name = type === 'module' ? `module${files.length+1}.js` : `script${files.length+1}.js`;
    const tpl = type === 'module'
      ? `// 自定义模块\nexport function myFunction() {\n  return 'hello';\n}\n`
      : `// 新建脚本\nfunction onEvent(e) {\n  console.log('event', e);\n}\n\ntwin.on('click', onEvent);\n`;
    setFiles(p => [...p, { id, name, type, code: tpl }]);
    setActiveId(id);
  };

  const deleteFile = (id: string) => {
    if (files.length <= 1) { onToast?.('至少保留一个文件', 'warning'); return; }
    setFiles(p => p.filter(f => f.id !== id));
    if (activeId === id) setActiveId(files[0].id);
  };

  const importFile = () => fileInputRef.current?.click();

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const id = 'f' + Date.now();
      setFiles(p => [...p, { id, name: file.name, type: 'script', code: String(reader.result || '') }]);
      setActiveId(id);
      onToast?.(`已导入 ${file.name}`, 'success');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportFile = () => {
    const blob = new Blob([code], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = active.name; a.click();
    URL.revokeObjectURL(url);
    onToast?.('已导出脚本', 'success');
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget; const s = ta.selectionStart; const en = ta.selectionEnd;
      updateCode(code.slice(0, s) + '  ' + code.slice(en));
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 2; });
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runScript(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveAll(); }
    if (e.key === '.') {
      setTimeout(() => {
        const ta = taRef.current!; const before = code.slice(0, ta.selectionStart);
        const m = before.match(/(\w+)\.$/);
        if (m) {
          const items = (API_DOCS.find(g => g.ns === m[1])?.items.map(i => i.sig.split('(')[0].split('.')[1]) ?? []);
          if (items.length) setAutocomplete({ items, pos: { x: 200, y: 200 } });
        }
      }, 0);
    }
    if (e.key === 'Escape') setAutocomplete(null);
  };

  const filteredFiles = files.filter(f => f.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="flex-1 flex flex-col bg-[#03142d] overflow-hidden">
      {/* Toolbar */}
      <div className="h-12 shrink-0 flex items-center justify-between px-4 bg-[#0a1830] border-b border-[#1a3a6e]">
        <div className="flex items-center gap-2 text-[#e8f4ff]">
          <FileCode2 className="w-4 h-4 text-[#4a9eff]"/>
          <span className="text-sm">脚本中心</span>
          <span className="text-xs text-[#4a6a96]">/ {active.name}</span>
          <span className="ml-3 px-1.5 py-0.5 rounded text-[10px] bg-[#1677ff]/15 text-[#4a9eff] border border-[#1677ff]/30">JavaScript ES2022</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] border ${errors.length ? 'bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/30' : 'bg-[#a5e075]/10 text-[#a5e075] border-[#a5e075]/30'}`}>
            {errors.length ? `${errors.length} 错误` : '无错误'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={runScript} className="flex items-center gap-1 px-3 h-7 rounded text-xs text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90">
            <Play className="w-3 h-3"/>运行
          </button>
          <button onClick={debugScript} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
            <Bug className="w-3 h-3"/>调试
          </button>
          <button onClick={stepRun} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
            <StepForward className="w-3 h-3"/>单步
          </button>
          <button onClick={testScript} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
            <FlaskConical className="w-3 h-3"/>测试
          </button>
          <button onClick={importFile} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
            <Upload className="w-3 h-3"/>导入
          </button>
          <button onClick={exportFile} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
            <Download className="w-3 h-3"/>导出
          </button>
          <button onClick={saveAll} className="flex items-center gap-1 px-2.5 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
            <Save className="w-3 h-3"/>保存全部
          </button>
          <input ref={fileInputRef} type="file" accept=".js,.ts,.txt" className="hidden" onChange={onImport}/>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: file tree */}
        <div className="w-56 shrink-0 bg-[#071629] border-r border-[#1a3a6e] flex flex-col">
          <div className="px-3 py-2 flex items-center justify-between border-b border-[#1a3a6e]">
            <span className="text-[10px] tracking-wider text-[#4a6a96] flex items-center gap-1.5">
              <FolderTree className="w-3 h-3"/>脚本管理
            </span>
            <div className="flex items-center gap-1">
              <button onClick={() => addFile('script')} title="新建脚本" className="w-5 h-5 flex items-center justify-center rounded text-[#4a6a96] hover:text-[#4a9eff] hover:bg-[#0a1830]">
                <Plus className="w-3 h-3"/>
              </button>
              <button onClick={() => addFile('module')} title="新建模块" className="w-5 h-5 flex items-center justify-center rounded text-[#4a6a96] hover:text-[#4a9eff] hover:bg-[#0a1830]">
                <Package className="w-3 h-3"/>
              </button>
            </div>
          </div>
          <div className="px-2 py-1.5 border-b border-[#1a3a6e]">
            <div className="relative">
              <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-[#4a6a96]"/>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索文件"
                className="w-full h-6 pl-6 pr-2 bg-[#0a1830] border border-[#1a3a6e] rounded text-[11px] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin py-2 text-xs">
            <div className="px-3 text-[10px] tracking-wider text-[#4a6a96] mb-1">用户脚本</div>
            {filteredFiles.map(f => (
              <div key={f.id} onClick={() => setActiveId(f.id)}
                className={`group flex items-center gap-1.5 px-3 py-1.5 cursor-pointer ${f.id === activeId ? 'bg-[#1677ff]/15 text-[#4a9eff] border-l-2 border-[#1677ff]' : 'text-[#8ba8c8] hover:bg-[#0a1830] border-l-2 border-transparent'}`}>
                {f.type === 'module' ? <Package className="w-3 h-3 shrink-0"/> : <FileCode2 className="w-3 h-3 shrink-0"/>}
                <span className="flex-1 truncate">{f.name}</span>
                {(breakpoints[f.id]?.size ?? 0) > 0 && <CircleDot className="w-2.5 h-2.5 text-[#ef4444]"/>}
                <button onClick={e => { e.stopPropagation(); deleteFile(f.id); }}
                  className="opacity-0 group-hover:opacity-100 text-[#4a6a96] hover:text-[#ef4444]">
                  <Trash2 className="w-3 h-3"/>
                </button>
              </div>
            ))}
            <div className="px-3 mt-3 text-[10px] tracking-wider text-[#4a6a96] mb-1">内置库</div>
            {API_DOCS.map(g => (
              <div key={g.ns}>
                <div onClick={() => setExpandedNs(s => { const n = new Set(s); n.has(g.ns) ? n.delete(g.ns) : n.add(g.ns); return n; })}
                  className="flex items-center gap-1.5 px-3 py-1 cursor-pointer text-[#8ba8c8] hover:text-[#4a9eff]">
                  {expandedNs.has(g.ns) ? <ChevronDown className="w-3 h-3"/> : <ChevronRight className="w-3 h-3"/>}
                  <Zap className="w-3 h-3"/>
                  <span>{g.ns}</span>
                  <span className="text-[#4a6a96] text-[10px] ml-auto">{g.desc}</span>
                </div>
                {expandedNs.has(g.ns) && g.items.map(it => (
                  <div key={it.sig} className="pl-9 pr-3 py-0.5 text-[10px] text-[#4a6a96] hover:text-[#c8dcf8] cursor-default">
                    {it.sig.split('(')[0]}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Center */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="h-8 shrink-0 flex items-center bg-[#071629] border-b border-[#1a3a6e] overflow-x-auto">
            {files.map(f => (
              <div key={f.id} onClick={() => setActiveId(f.id)}
                className={`group flex items-center gap-1.5 px-3 h-full text-[11px] cursor-pointer border-r border-[#1a3a6e] ${f.id === activeId ? 'bg-[#03142d] text-[#4a9eff]' : 'text-[#8ba8c8] hover:bg-[#0a1830]'}`}>
                {f.type === 'module' ? <Package className="w-3 h-3"/> : <FileCode2 className="w-3 h-3"/>}
                <span>{f.name}</span>
                {files.length > 1 && (
                  <button onClick={e => { e.stopPropagation(); deleteFile(f.id); }}
                    className="opacity-0 group-hover:opacity-100 text-[#4a6a96] hover:text-[#ef4444]">
                    <X className="w-3 h-3"/>
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Editor */}
          <div className="flex-1 flex overflow-hidden relative bg-[#03142d]">
            <div className="w-12 shrink-0 bg-[#071629] border-r border-[#1a3a6e] py-3 select-none overflow-hidden font-mono text-[12px] leading-[18px]">
              {lines.map((_, i) => {
                const ln = i + 1;
                const hasBreak = activeBreaks.has(ln);
                const errLine = errors.find(e => e.line === ln);
                return (
                  <div key={i} onClick={() => toggleBreak(ln)} className="flex items-center justify-end pr-1.5 gap-1 cursor-pointer hover:bg-[#0a1830] group">
                    {hasBreak ? <CircleDot className="w-2.5 h-2.5 text-[#ef4444]"/> :
                      <span className="w-2.5 h-2.5 inline-block rounded-full opacity-0 group-hover:opacity-50 bg-[#ef4444]/40"/>}
                    <span className={errLine ? 'text-[#ef4444]' : 'text-[#4a6a96]'}>{ln}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex-1 relative overflow-auto">
              <pre aria-hidden
                className="absolute inset-0 m-0 p-3 font-mono text-[12px] leading-[18px] whitespace-pre-wrap break-words pointer-events-none text-[#e8f4ff]"
                dangerouslySetInnerHTML={{ __html: highlight(code) + '\n' }}/>
              <textarea
                ref={taRef}
                value={code}
                onChange={e => updateCode(e.target.value)}
                onKeyDown={onKey}
                spellCheck={false}
                className="absolute inset-0 w-full h-full resize-none p-3 bg-transparent text-transparent caret-[#4a9eff] font-mono text-[12px] leading-[18px] outline-none whitespace-pre-wrap break-words selection:bg-[#1677ff]/30"
              />
              {autocomplete && (
                <div className="absolute top-3 right-3 w-48 bg-[#0a1830] border border-[#1a3a6e] rounded shadow-xl z-10">
                  <div className="text-[10px] text-[#4a6a96] px-2 py-1 border-b border-[#1a3a6e]">自动补全</div>
                  {autocomplete.items.map(it => (
                    <div key={it} className="px-2 py-1 text-xs text-[#c8dcf8] hover:bg-[#1677ff]/20 hover:text-[#4a9eff] cursor-pointer"
                      onClick={() => {
                        const ta = taRef.current!; const s = ta.selectionStart;
                        updateCode(code.slice(0, s) + it + code.slice(s));
                        setAutocomplete(null);
                      }}>
                      {it}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom panel */}
          <div className="h-60 shrink-0 border-t border-[#1a3a6e] flex flex-col bg-[#071629]">
            <div className="flex border-b border-[#1a3a6e] shrink-0">
              {([
                { k: 'console', l: '控制台', i: Terminal },
                { k: 'vars', l: '变量', i: ListTree },
                { k: 'breakpoints', l: `断点(${activeBreaks.size})`, i: CircleDot },
                { k: 'test', l: '测试', i: FlaskConical },
              ] as const).map(t => (
                <button key={t.k} onClick={() => setBottomTab(t.k)}
                  className={`flex items-center gap-1.5 px-3 h-8 text-[11px] transition-all ${bottomTab===t.k?'text-[#4a9eff] border-b-2 border-[#1677ff] bg-[#0a1830]':'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
                  <t.i className="w-3 h-3"/>{t.l}
                </button>
              ))}
              <div className="flex-1"/>
              {bottomTab==='console' && (
                <button onClick={()=>setLogs([])} className="px-3 h-8 text-[11px] text-[#4a6a96] hover:text-[#ef4444]">清空</button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin px-3 py-2 font-mono text-[11px] leading-[18px]">
              {bottomTab==='console' && logs.map((l,i)=>(
                <div key={i} className={
                  l.kind==='error'?'text-[#ef4444]':
                  l.kind==='warn'?'text-[#eab308]':
                  l.kind==='info'?'text-[#4a9eff]':'text-[#c8dcf8]'
                }>{l.text}</div>
              ))}
              {bottomTab==='vars' && (
                vars.length === 0
                  ? <div className="text-[#4a6a96]">运行后将显示已声明的变量</div>
                  : <table className="w-full text-[11px]">
                      <thead><tr className="text-[#4a6a96] text-left"><th className="py-1 w-1/3">名称</th><th>值</th></tr></thead>
                      <tbody>{vars.map(v=>(<tr key={v.name} className="border-t border-[#1a3a6e]"><td className="py-1 text-[#4a9eff]">{v.name}</td><td className="text-[#a5e075] break-all">{v.value}</td></tr>))}</tbody>
                    </table>
              )}
              {bottomTab==='breakpoints' && (
                activeBreaks.size===0
                  ? <div className="text-[#4a6a96]">点击行号添加断点 - 调试模式下程序将在断点处暂停</div>
                  : Array.from(activeBreaks).sort((a,b)=>a-b).map(ln=>(
                      <div key={ln} className="flex items-center gap-2 text-[#c8dcf8]">
                        <CircleDot className="w-3 h-3 text-[#ef4444]"/>第 {ln} 行 <span className="text-[#4a6a96]">- {lines[ln-1]?.trim().slice(0,80)}</span>
                        <button onClick={()=>toggleBreak(ln)} className="ml-auto text-[#4a6a96] hover:text-[#ef4444]">移除</button>
                      </div>
                    ))
              )}
              {bottomTab==='test' && (
                tests.length === 0
                  ? <div className="text-[#4a6a96]">点击 "测试" 按钮运行内置用例。在脚本中可使用 console.assert(cond, msg) 自定义断言。</div>
                  : <div className="space-y-1">
                      {tests.map(t => (
                        <div key={t.name} className={`flex items-center gap-2 ${t.pass ? 'text-[#a5e075]' : 'text-[#ef4444]'}`}>
                          <span className="w-4 inline-block">{t.pass ? '✓' : '✗'}</span>
                          <span>{t.name}</span>
                          {t.msg && <span className="text-[#4a6a96]">- {t.msg}</span>}
                        </div>
                      ))}
                      <div className="mt-2 pt-2 border-t border-[#1a3a6e] text-[#4a6a96]">
                        共 {tests.length} 项, 通过 {tests.filter(t=>t.pass).length}, 失败 {tests.filter(t=>!t.pass).length}
                      </div>
                    </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: API reference */}
        {showApi && (
          <div className="w-64 shrink-0 bg-[#071629] border-l border-[#1a3a6e] flex flex-col">
            <div className="px-3 py-2 text-[10px] tracking-wider text-[#4a6a96] flex items-center justify-between border-b border-[#1a3a6e]">
              <span className="flex items-center gap-1.5"><BookOpen className="w-3 h-3"/>API 参考</span>
              <button onClick={()=>setShowApi(false)} className="text-[#4a6a96] hover:text-[#ef4444]"><X className="w-3 h-3"/></button>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin px-2 py-2 space-y-3">
              {API_DOCS.map(g=>(
                <div key={g.ns}>
                  <div className="text-[11px] text-[#4a9eff] px-2 mb-1 flex items-center justify-between">
                    <span>{g.ns}</span>
                    <span className="text-[10px] text-[#4a6a96]">{g.desc}</span>
                  </div>
                  {g.items.map(it=>(
                    <div key={it.sig} className="px-2 py-1 hover:bg-[#0a1830] rounded cursor-pointer"
                      onClick={()=>{
                        const ta = taRef.current!; const s = ta.selectionStart;
                        const snippet = it.sig + ';';
                        updateCode(code.slice(0,s)+snippet+code.slice(s));
                      }}>
                      <div className="text-[11px] text-[#c8dcf8] font-mono">{it.sig}</div>
                      <div className="text-[10px] text-[#4a6a96]">{it.desc}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="h-6 shrink-0 flex items-center justify-between px-3 bg-[#0a1830] border-t border-[#1a3a6e] text-[10px] text-[#4a6a96]">
        <div className="flex items-center gap-3">
          <span>文件 {files.length}</span>
          <span>行 {lines.length}</span>
          <span>字符 {code.length}</span>
          <span className={errors.length?'text-[#ef4444]':'text-[#a5e075]'}>{errors.length?`${errors.length} 个错误`:'无错误'}</span>
        </div>
        <div className="flex items-center gap-3">
          <span>UTF-8</span><span>LF</span><span>JavaScript ES2022</span>
          {!showApi && <button onClick={()=>setShowApi(true)} className="hover:text-[#4a9eff]">显示 API</button>}
        </div>
      </div>
    </div>
  );
}

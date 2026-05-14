import { useState } from 'react';
import {
  X, Tent, BarChart3, Zap, LayoutList, ChevronLeft, Sparkles,
  Image as ImageIcon, HelpCircle, Minus, Plus,
} from 'lucide-react';

type Stage = 'pick' | 'editor';
type Template = 'simple' | 'echarts' | 'event' | 'goview';
type EditorTab = 'code' | 'info';
type PreviewTab = 'sales' | 'a' | 'b' | 'c' | 'd';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (name: string) => void;
}

const TEMPLATES: { key: Template; title: string; desc: string; icon: any; color: string }[] = [
  { key: 'simple',  title: '简单模板',     desc: '配置基础结构，适合随意发挥',         icon: Tent,        color: '#4a9eff' },
  { key: 'echarts', title: 'ECharts 模板', desc: '配置完整案例，默认导入 ECharts 依赖', icon: BarChart3,   color: '#22c55e' },
  { key: 'event',   title: '交互事件模板', desc: '配置交互事件案例，结合大屏编辑器「事件-交互」使用', icon: Zap, color: '#eab308' },
  { key: 'goview',  title: '渲染大屏配置项案例', desc: '大屏右侧编辑器展示配置项（大屏中查看效果）', icon: LayoutList, color: '#a855f7' },
];

const SIMPLE_CODE = `<script setup>
import { ref, onMounted } from 'vue'
import 'echarts'

// 挂载节点
const dom = ref()
// echarts 实例
let echartInstance = null

// 初始化配置
const initOption = (newData) => {
  var option = {
    backgroundColor: "rgba(0,0,0,0)",
    tooltip: {},
    legend: {
      data: newData?.legend
    },
    xAxis: {
      data: newData?.xAxis
    },
    yAxis: {},
    series: [
      {
        name: newData?.barName,
        type: 'bar',
        data: newData?.dataList
      }
    ]
  }
  return option
}`;

const EVENT_CODE = `<script setup>
import { ref, onMounted } from 'vue'

const btnList = ref([])
const select = ref(0)

// DOM 挂载后初始化
onMounted(() => {
  // 触发表示「初始化」的钩子
  window.postMessage({
    type: 'inited',
    data: undefined,
  })
})

// 接收数据更新推送消息
window.addEventListener('message', async (event) => {
  const { type, data } = event.data
  // 更新数据
  if (type === 'update') {
    btnList.value = data.btnList
  }
}, false);

// 选中内容
const selectHanble = (index, item) => {
  select.value = index
  window.postMessage({
    type: 'hookEmitEvent',
    data:`;

export function RemoteComponentCreator({ open, onClose, onCreated }: Props) {
  const [stage, setStage] = useState<Stage>('pick');
  const [tpl, setTpl] = useState<Template>('simple');
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [editorTab, setEditorTab] = useState<EditorTab>('code');
  const [activeFile, setActiveFile] = useState('App.vue');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('sales');
  const [showError, setShowError] = useState(true);
  const [points, setPoints] = useState(0);
  const [headHTML, setHeadHTML] = useState('<link href="https://cdn.jsdelivr.net/npm/tailwindcss@latest/dist/tailwind.min.css" rel="stylesheet">');
  const [bodyHTML, setBodyHTML] = useState('<!-- 在body末尾插入脚本 -->');
  const [importCode, setImportCode] = useState("import CUI from 'casual-ui-vue' // 引入 Import Map 的依赖");
  const [useCode, setUseCode] = useState('app.use(CUI)');

  if (!open) return null;

  const reset = () => {
    setStage('pick'); setTpl('simple'); setName(''); setDesc('');
    setEditorTab('code'); setActiveFile('App.vue'); setPreviewTab('sales');
  };
  const close = () => { reset(); onClose(); };
  const handleCreate = () => {
    if (!name.trim()) return;
    setStage('editor');
  };
  const handleSave = () => {
    onCreated(name.trim() || '远程组件');
    reset();
  };

  // ────────────────────────────────────────
  // Stage 1: pick template + name + desc
  // ────────────────────────────────────────
  if (stage === 'pick') {
    return (
      <div className="fixed inset-0 z-[420] flex items-center justify-center bg-black/60" onClick={close}>
        <div className="w-[760px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
            <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>创建远程组件</span>
            <button onClick={close} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
          </div>

          <div className="px-6 py-5">
            <div className="grid grid-cols-4 gap-3 mb-5">
              {TEMPLATES.map(t => {
                const I = t.icon; const active = tpl === t.key;
                return (
                  <button
                    key={t.key}
                    onClick={() => setTpl(t.key)}
                    className={`p-4 rounded-lg border text-left transition-all flex flex-col gap-2.5 min-h-[148px]
                      ${active ? 'border-[#1677ff] bg-[#1677ff]/10 shadow-lg shadow-[#1677ff]/20' : 'border-[#1a3a6e] bg-[#0a1f3e] hover:border-[#2a5aae]'}`}
                  >
                    <I className="w-7 h-7" style={{ color: t.color }} />
                    <div className="text-xs text-[#e8f4ff]" style={{ fontWeight: 600 }}>{t.title}</div>
                    <div className="text-[11px] text-[#8ba8c8] leading-relaxed">{t.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="w-20 text-[12px] text-[#c8dcf8] pt-1.5 text-right shrink-0">
                  <span className="text-[#ff4d4f] mr-0.5">*</span>组件名称
                </div>
                <div className="flex-1 relative">
                  <input
                    value={name}
                    maxLength={40}
                    onChange={e => setName(e.target.value)}
                    placeholder="请输入组件名称"
                    className="w-full h-9 px-3 pr-14 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{name.length} / 40</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-20 text-[12px] text-[#c8dcf8] pt-1.5 text-right shrink-0">功能描述</div>
                <div className="flex-1 relative">
                  <textarea
                    value={desc}
                    maxLength={1000}
                    onChange={e => setDesc(e.target.value)}
                    rows={3}
                    placeholder="请输入功能描述"
                    className="w-full px-3 py-2 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff] resize-none"
                  />
                  <span className="absolute right-3 bottom-2 text-[10px] text-[#4a6a96]">{desc.length} / 1000</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
            <button onClick={close} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
            <button
              onClick={handleCreate}
              disabled={!name.trim()}
              className={`px-5 h-8 rounded text-sm text-white transition-all ${name.trim() ? 'bg-[#1677ff] hover:bg-[#0958d9]' : 'bg-[#1a3a6e] cursor-not-allowed'}`}
            >创建</button>
          </div>
        </div>
      </div>
    );
  }

  // ────────────────────────────────────────
  // Stage 2: full-screen editor
  // ────────────────────────────────────────
  const sourceCode = tpl === 'event' ? EVENT_CODE : SIMPLE_CODE;
  const codeLines = sourceCode.split('\n');

  return (
    <div className="fixed inset-0 z-[420] bg-[#03142d] flex flex-col">
      {/* Top bar */}
      <div className="h-12 shrink-0 flex items-center justify-between px-4 border-b border-[#1a3a6e] bg-[#0a1830]">
        <div className="flex items-center gap-1">
          <button onClick={close} className="flex items-center gap-1 px-2 h-7 text-xs text-[#8ba8c8] hover:text-[#e8f4ff]">
            <ChevronLeft className="w-3.5 h-3.5" /> 返回
          </button>
          <div className="w-px h-4 bg-[#1a3a6e] mx-2" />
          {(['code', 'info'] as EditorTab[]).map(k => {
            const active = editorTab === k;
            return (
              <button
                key={k}
                onClick={() => setEditorTab(k)}
                className={`relative px-4 h-9 text-xs transition-all ${active ? 'text-[#4a9eff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
              >
                {k === 'code' ? '编辑代码' : '编辑信息'}
                {active && <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#1677ff] rounded-full" />}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 h-7 rounded text-xs text-[#a855f7] border border-[#a855f7]/50 hover:bg-[#a855f7]/10">
            <Sparkles className="w-3.5 h-3.5" /> AI 生成组件
          </button>
          {editorTab === 'code' && (
            <>
              <div className="flex items-center gap-1.5 text-[11px] text-[#8ba8c8] mr-2">
                <span>切换模式：</span>
                <span className="text-[#4a9eff]">● 编辑</span>
                <span className="text-[#4a9eff] inline-flex items-center gap-1 ml-2"><HelpCircle className="w-3 h-3" /> 开发说明</span>
              </div>
            </>
          )}
          <button className="px-3 h-7 rounded text-xs text-white bg-[#faad14] hover:bg-[#d48806]">修改默认数据</button>
          <button onClick={handleSave} className="px-3 h-7 rounded text-xs text-white bg-[#1677ff] hover:bg-[#0958d9]">保存「Ctrl + S」</button>
        </div>
      </div>

      {editorTab === 'code' ? (
        <div className="flex-1 flex overflow-hidden">
          {/* Left: code area */}
          <div className="flex-1 flex flex-col border-r border-[#1a3a6e] min-w-0">
            {/* file tabs */}
            <div className="h-9 shrink-0 flex items-center px-2 gap-1 border-b border-[#1a3a6e] bg-[#0a1830]">
              {['App.vue', 'tsconfig.json', 'Import Map'].map(f => {
                const active = activeFile === f;
                return (
                  <button
                    key={f}
                    onClick={() => setActiveFile(f)}
                    className={`px-3 h-7 rounded-t text-xs transition-all ${active ? 'text-[#4a9eff] bg-[#03142d]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
                  >{f}</button>
                );
              })}
            </div>
            {/* code body */}
            <div className="flex-1 overflow-auto scrollbar-thin bg-[#03142d] relative">
              <div className="flex font-mono text-[12px] leading-[20px]">
                <div className="shrink-0 px-3 py-2 text-right text-[#4a6a96] select-none border-r border-[#1a3a6e]">
                  {codeLines.map((_, i) => <div key={i}>{i + 1}</div>)}
                </div>
                <pre className="px-3 py-2 text-[#c8dcf8] whitespace-pre">{codeLines.map((l, i) => (
                  <div key={i}>{highlightLine(l)}</div>
                ))}</pre>
              </div>
              <div className="absolute bottom-2 right-3 flex items-center gap-2 text-[11px] text-[#8ba8c8] bg-[#0a1830]/80 backdrop-blur px-2 py-1 rounded border border-[#1a3a6e]">
                <span>Show Error</span>
                <button onClick={() => setShowError(!showError)} className={`relative w-7 h-4 rounded-full transition-all ${showError ? 'bg-[#22c55e]' : 'bg-[#1a3a6e]'}`}>
                  <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${showError ? 'left-3.5' : 'left-0.5'}`} />
                </button>
              </div>
            </div>
          </div>
          {/* Right: preview */}
          <div className="w-[480px] shrink-0 flex flex-col bg-[#0a1830]">
            <div className="h-9 shrink-0 flex items-center gap-1 px-3 border-b border-[#1a3a6e]">
              {tpl === 'event' ? (
                (['a','b','c','d'] as PreviewTab[]).map(k => {
                  const active = previewTab === k;
                  return (
                    <button key={k} onClick={() => setPreviewTab(k)}
                      className={`px-3 h-7 rounded text-[11px] transition-all ${active ? 'text-white bg-[#1677ff]' : 'text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff]'}`}
                    >选项{k.toUpperCase()}</button>
                  );
                })
              ) : (
                <div className="flex items-center gap-2 text-[11px] text-[#8ba8c8]">
                  <span className="inline-block w-3 h-3 rounded-sm bg-[#4a9eff]" /> 销量
                </div>
              )}
            </div>
            <div className="flex-1 p-4 overflow-hidden">
              {tpl === 'event' ? (
                <EventPreview tab={previewTab} />
              ) : (
                <BarPreview />
              )}
            </div>
          </div>
        </div>
      ) : (
        <InfoEditor
          name={name} setName={setName}
          desc={desc} setDesc={setDesc}
          points={points} setPoints={setPoints}
          headHTML={headHTML} setHeadHTML={setHeadHTML}
          bodyHTML={bodyHTML} setBodyHTML={setBodyHTML}
          importCode={importCode} setImportCode={setImportCode}
          useCode={useCode} setUseCode={setUseCode}
        />
      )}
    </div>
  );
}

function highlightLine(line: string): React.ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('<!--')) {
    return <span className="text-[#4a6a96]">{line || '\u00A0'}</span>;
  }
  return <span>{line || '\u00A0'}</span>;
}

function BarPreview() {
  const data = [
    { label: '衬衫', value: 5 },
    { label: '羊毛衫', value: 20 },
    { label: '雪纺衫', value: 36 },
    { label: '裤子', value: 10 },
    { label: '高跟鞋', value: 10 },
    { label: '袜子', value: 20 },
  ];
  const max = 40;
  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-1 flex items-end gap-2 border-l border-b border-[#1a3a6e] relative px-4 pb-2 pt-2">
        {[40, 30, 20, 10, 0].map((y, i) => (
          <div key={i} className="absolute left-0 right-0 border-t border-[#1a3a6e] border-dashed flex items-center" style={{ top: `${(i / 4) * 100}%` }}>
            <span className="absolute -left-6 -translate-y-1/2 text-[10px] text-[#8ba8c8]">{y}</span>
          </div>
        ))}
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 relative z-10">
            <div className="w-full bg-[#4a9eff] rounded-t-sm relative group" style={{ height: `${(d.value / max) * 100}%` }}>
              {d.label === '羊毛衫' && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-[#0a1f3e] border border-[#1a3a6e] text-[10px] whitespace-nowrap">
                  <div className="text-[#8ba8c8]">销量</div>
                  <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#4a9eff]" /><span className="text-[#e8f4ff]">羊毛衫</span><span className="text-[#e8f4ff] ml-2">20</span></div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="h-6 shrink-0 flex gap-2 px-4">
        {data.map((d, i) => (
          <div key={i} className="flex-1 text-center text-[10px] text-[#8ba8c8]">{d.label}</div>
        ))}
      </div>
    </div>
  );
}

function EventPreview({ tab }: { tab: PreviewTab }) {
  const map: Record<string, string> = { a: '选项A', b: '选项B', c: '选项C', d: '选项D' };
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="px-6 py-4 rounded border border-[#1677ff] bg-[#1677ff]/10 text-[#4a9eff] text-sm">
        当前选中：{map[tab] || '选项A'}
      </div>
    </div>
  );
}

function InfoEditor(p: {
  name: string; setName: (v: string) => void;
  desc: string; setDesc: (v: string) => void;
  points: number; setPoints: (n: number) => void;
  headHTML: string; setHeadHTML: (v: string) => void;
  bodyHTML: string; setBodyHTML: (v: string) => void;
  importCode: string; setImportCode: (v: string) => void;
  useCode: string; setUseCode: (v: string) => void;
}) {
  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left form */}
      <div className="w-[560px] shrink-0 border-r border-[#1a3a6e] overflow-y-auto scrollbar-thin p-6 space-y-5">
        <Row label="组件名称" required>
          <div className="relative">
            <input
              value={p.name} maxLength={40}
              onChange={e => p.setName(e.target.value)}
              className="w-full h-9 px-3 pr-14 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] outline-none focus:border-[#1677ff]"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{p.name.length} / 40</span>
          </div>
        </Row>
        <Row label="功能描述">
          <div className="relative">
            <textarea
              value={p.desc} maxLength={1000} rows={3}
              onChange={e => p.setDesc(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#0a1f3e] border border-[#1a3a6e] rounded text-[#e8f4ff] outline-none focus:border-[#1677ff] resize-none"
            />
            <span className="absolute right-3 bottom-2 text-[10px] text-[#4a6a96]">{p.desc.length} / 1000</span>
          </div>
        </Row>
        <Row label="组件积分">
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#0a1f3e] border border-[#1a3a6e] rounded h-9 px-2 w-40">
              <input
                type="number" value={p.points}
                onChange={e => p.setPoints(Number(e.target.value) || 0)}
                className="flex-1 bg-transparent text-xs text-[#e8f4ff] outline-none"
              />
              <button onClick={() => p.setPoints(Math.max(0, p.points - 1))} className="w-5 h-5 rounded text-[#8ba8c8] hover:text-[#4a9eff] flex items-center justify-center"><Minus className="w-3 h-3" /></button>
              <button onClick={() => p.setPoints(p.points + 1)} className="w-5 h-5 rounded text-[#8ba8c8] hover:text-[#4a9eff] flex items-center justify-center"><Plus className="w-3 h-3" /></button>
            </div>
            <HelpCircle className="w-4 h-4 text-[#4a6a96]" />
          </div>
        </Row>
        <Row label="展示图片">
          <label className="block">
            <input type="file" accept=".png,.jpg,.jpeg,.gif" className="hidden" />
            <div className="rounded border-2 border-dashed border-[#1a3a6e] hover:border-[#1677ff] flex flex-col items-center justify-center gap-2 cursor-pointer transition-all py-10">
              <ImageIcon className="w-12 h-12 text-[#2a4a7e]" />
              <span className="text-[11px] text-[#8ba8c8]">需小于 5M，格式为 png / jpg / gif 的文件</span>
              <span className="text-[11px] text-[#8ba8c8]">支持截图后 Ctrl + V 粘贴</span>
            </div>
          </label>
        </Row>
      </div>
      {/* Right code blocks */}
      <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-4">
        <CodeRow label="headHTML" v={p.headHTML} onChange={p.setHeadHTML} />
        <CodeRow label="bodyHTML" v={p.bodyHTML} onChange={p.setBodyHTML} />
        <CodeRow label="import" v={p.importCode} onChange={p.setImportCode} />
        <CodeRow label="use" v={p.useCode} onChange={p.setUseCode} small />
      </div>
    </div>
  );
}

function Row({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-20 text-[12px] text-[#c8dcf8] pt-2 text-right shrink-0">
        {required && <span className="text-[#ff4d4f] mr-0.5">*</span>}{label}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function CodeRow({ label, v, onChange, small }: { label: string; v: string; onChange: (v: string) => void; small?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-20 text-[12px] text-[#c8dcf8] pt-2 text-right shrink-0">{label}</div>
      <textarea
        value={v}
        onChange={e => onChange(e.target.value)}
        rows={small ? 2 : 6}
        className="flex-1 px-3 py-2 text-[12px] bg-[#03142d] border border-[#1a3a6e] rounded font-mono text-[#c8dcf8] outline-none focus:border-[#1677ff] resize-none"
      />
    </div>
  );
}

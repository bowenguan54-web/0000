import { useState } from 'react';
import { X, Code2 } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onInsert: (config: { name: string; html: string; mountScript?: string; w: number; h: number }) => void;
}

const SAMPLE_HTML = `<div style="padding:12px;color:#c8dcf8;background:#03142d;border:1px solid #1a3a6e;border-radius:6px;height:100%;box-sizing:border-box">
  <div style="font-size:12px;color:#4a9eff;margin-bottom:6px">第三方 DOM 插件</div>
  <div style="font-size:11px">在此渲染外部 HTML 或挂载 JS 库 (例如 ECharts / D3 / Leaflet 容器)。</div>
</div>`;

export function DomPluginModal({ open, onClose, onInsert }: Props) {
  const [name, setName] = useState('DOM 插件');
  const [html, setHtml] = useState(SAMPLE_HTML);
  const [script, setScript] = useState('');
  const [w, setW] = useState(320);
  const [h, setH] = useState(200);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="w-[640px] max-h-[88vh] flex flex-col rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-[#4a9eff]"/>
            <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>插入第三方 DOM 插件</span>
          </div>
          <button onClick={onClose} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4"/></button>
        </div>

        <div className="px-5 py-4 space-y-3 overflow-y-auto scrollbar-thin">
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-1">
              <div className="text-[10px] text-[#4a6a96] mb-1">名称</div>
              <input value={name} onChange={e => setName(e.target.value)}
                className="w-full px-2 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
            </label>
            <label>
              <div className="text-[10px] text-[#4a6a96] mb-1">宽度</div>
              <input type="number" value={w} onChange={e => setW(Number(e.target.value) || 0)}
                className="w-full px-2 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
            </label>
            <label>
              <div className="text-[10px] text-[#4a6a96] mb-1">高度</div>
              <input type="number" value={h} onChange={e => setH(Number(e.target.value) || 0)}
                className="w-full px-2 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"/>
            </label>
          </div>
          <div>
            <div className="text-[10px] text-[#4a6a96] mb-1">HTML 模板</div>
            <textarea value={html} onChange={e => setHtml(e.target.value)} rows={8}
              className="w-full px-2 py-2 rounded text-[11px] font-mono bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] outline-none focus:border-[#1677ff]"/>
          </div>
          <div>
            <div className="text-[10px] text-[#4a6a96] mb-1">挂载脚本 (可选,运行时 container 变量为根 DOM)</div>
            <textarea value={script} onChange={e => setScript(e.target.value)} rows={5}
              placeholder="// 例: const chart = echarts.init(container); chart.setOption({...});"
              className="w-full px-2 py-2 rounded text-[11px] font-mono bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] outline-none focus:border-[#1677ff] placeholder:text-[#4a6a96]"/>
          </div>
          <div>
            <div className="text-[10px] text-[#4a6a96] mb-1">预览</div>
            <div className="rounded border border-[#1a3a6e] overflow-hidden" style={{ width: w, height: h, maxWidth: '100%' }}
              dangerouslySetInnerHTML={{ __html: html }}/>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
          <button onClick={onClose} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
          <button onClick={() => { onInsert({ name, html, mountScript: script || undefined, w, h }); onClose(); }}
            className="px-4 h-8 rounded text-sm text-white bg-[#1677ff] hover:bg-[#0958d9]">插入到画布</button>
        </div>
      </div>
    </div>
  );
}

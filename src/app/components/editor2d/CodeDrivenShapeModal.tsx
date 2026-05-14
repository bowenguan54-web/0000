import React, { useState, useEffect, useRef } from 'react';
import { X, Check, Code2 } from 'lucide-react';

interface ShapeConfig {
  d?: string;            // path d
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  width?: number;
  height?: number;
  viewBox?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onRegister: (svg: string, name: string, script: string) => void;
}

const SAMPLE = `// 在此用代码绘制 SVG 图元。
// 可用 API: canvas.createShape(config)
//   config: { d, fill, stroke, strokeWidth, width, height, viewBox }
canvas.createShape({
  width: 120, height: 120,
  viewBox: "0 0 120 120",
  d: "M60 10 L110 100 L10 100 Z",
  fill: "rgba(22,119,255,0.25)",
  stroke: "#4a9eff",
  strokeWidth: 3,
});
`;

// Code-driven shape editor used by 资源库 → 图元 → 代码驱动. The script
// receives a `canvas.createShape(config)` API. On execute we capture the
// configs, render a preview SVG, and let the user "register as component".
// On register we persist the rendered SVG snapshot + the original script.
export function CodeDrivenShapeModal({ open, onClose, onRegister }: Props) {
  const [code, setCode] = useState(SAMPLE);
  const [name, setName] = useState('代码图元');
  const [shapes, setShapes] = useState<ShapeConfig[]>([]);
  const [error, setError] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (open) execute(); /* eslint-disable-next-line */ }, [open, code]);

  const execute = () => {
    const collected: ShapeConfig[] = [];
    const canvas = { createShape: (cfg: ShapeConfig) => collected.push(cfg) };
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function('canvas', `"use strict"; ${code}`);
      fn(canvas);
      setShapes(collected);
      setError(null);
    } catch (err: any) {
      setError(String(err?.message ?? err));
    }
  };

  const buildSvg = (): string => {
    const W = Math.max(...shapes.map(s => s.width  ?? 100), 100);
    const H = Math.max(...shapes.map(s => s.height ?? 100), 100);
    const vb = shapes[0]?.viewBox ?? `0 0 ${W} ${H}`;
    const body = shapes.map(s =>
      `<path d="${s.d ?? ''}" fill="${s.fill ?? 'none'}" stroke="${s.stroke ?? 'currentColor'}" stroke-width="${s.strokeWidth ?? 1}"/>`
    ).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${vb}">${body}</svg>`;
  };

  const handleRegister = () => {
    if (shapes.length === 0) { setError('没有可注册的图形，请先执行脚本'); return; }
    onRegister(buildSvg(), name, code);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] bg-black/60 flex items-center justify-center" onClick={onClose}>
      <div className="bg-[#0e1d38] border border-[#1a3a6e] rounded-lg shadow-2xl w-[1080px] h-[640px] flex flex-col" onClick={e=>e.stopPropagation()}>
        <div className="h-11 shrink-0 flex items-center justify-between px-4 border-b border-[#1a3a6e]">
          <div className="flex items-center gap-3">
            <Code2 className="w-4 h-4 text-[#4a9eff]"/>
            <span className="text-sm text-[#c8dcf8]">代码驱动图元</span>
            <input value={name} onChange={e=>setName(e.target.value)}
              className="bg-[#03142d] border border-[#1a3a6e] rounded px-2 h-7 text-xs text-[#c8dcf8] outline-none focus:border-[#1677ff]"/>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleRegister}
              className="h-7 px-3 rounded bg-[#22c55e] text-white text-xs flex items-center gap-1 hover:bg-[#16a34a]">
              <Check className="w-3.5 h-3.5"/> 平台发布
            </button>
            <button onClick={onClose}
              className="h-7 px-3 rounded bg-[#1a3a6e]/50 text-[#8ba8c8] text-xs hover:bg-[#ef4444]/20 hover:text-[#ef4444]">
              取消
            </button>
            <button onClick={onClose} className="w-7 h-7 rounded hover:bg-[#1677ff]/15 text-[#8ba8c8] flex items-center justify-center">
              <X className="w-4 h-4"/>
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="w-1/2 border-r border-[#1a3a6e] flex flex-col">
            <div className="px-3 py-1.5 text-[10px] text-[#4a6a96] border-b border-[#1a3a6e] bg-[#071629]">脚本</div>
            <textarea
              value={code} onChange={e=>setCode(e.target.value)}
              spellCheck={false}
              className="flex-1 bg-[#03142d] text-[#c8dcf8] text-[12px] leading-5 font-mono px-3 py-2 outline-none resize-none scrollbar-thin"
            />
          </div>
          <div className="w-1/2 flex flex-col bg-[#071629]">
            <div className="px-3 py-1.5 text-[10px] text-[#4a6a96] border-b border-[#1a3a6e] flex items-center justify-between">
              <span>预览</span>
              <span>{shapes.length} 个 shape</span>
            </div>
            <div ref={previewRef} className="flex-1 flex items-center justify-center p-6 overflow-auto">
              {error ? (
                <pre className="text-[#ef4444] text-xs whitespace-pre-wrap">{error}</pre>
              ) : (
                <div
                  className="bg-[#03142d] border border-[#1a3a6e] rounded p-3 text-[#4a9eff]"
                  dangerouslySetInnerHTML={{ __html: buildSvg() }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

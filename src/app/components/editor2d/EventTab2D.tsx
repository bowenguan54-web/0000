import { useState } from 'react';
import { Code2, FileBox } from 'lucide-react';

export interface EventTab2DProps {
  elId: string;
  elName: string;
  scriptFunctions: string[];
  eventBindings: Record<string, string>;
  onSetEventBinding: (evKey: string, fnName: string) => void;
}

const SCRIPT_EVENT_TYPES = [
  { key: 'onClick',      label: '点击 (click)' },
  { key: 'onDblClick',   label: '双击 (dblclick)' },
  { key: 'onHover',      label: '移入 (mouseenter)' },
  { key: 'onLeave',      label: '移出 (mouseleave)' },
  { key: 'onDataUpdate', label: '数据更新' },
  { key: 'onLoad',       label: '加载完成' },
] as const;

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

// Mirrors the twin-app's EventTabContent UI. Keeps independent local state
// for sub-tab + interaction events list. Script binding state is owned by the
// parent and passed in.
export function EventTab2D({
  elId, scriptFunctions, eventBindings, onSetEventBinding,
}: EventTab2DProps) {
  const [sub, setSub] = useState<'interaction' | 'basic' | 'advanced'>('interaction');
  const [events, setEvents] = useState<{ id: string; name: string }[]>([]);

  return (
    <div className="flex -m-3">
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
                ${active ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
              {active && <div className="absolute left-0 top-2 bottom-2 w-0.5 bg-[#1677ff] rounded-r" />}
              <span className="text-[10px] [writing-mode:vertical-rl] tracking-widest">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 p-3 min-w-0 space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[#1a3a6e]">
          <span className="text-[11px] text-[#4a6a96]">组件 ID:</span>
          <span className="text-[11px] text-[#c8dcf8] truncate">{elId}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-[#c8dcf8]">
            {sub === 'interaction' && '交互事件配置'}
            {sub === 'basic' && '自定义基础事件配置'}
            {sub === 'advanced' && '自定义高级事件配置'}
          </span>
          <button
            onClick={() => {
              if (sub === 'interaction') {
                const id = `evt-${Date.now()}`;
                setEvents(p => [...p, { id, name: `事件 ${p.length + 1}` }]);
              }
            }}
            className="px-2 h-7 rounded text-xs text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10 hover:bg-[#1677ff]/20 flex items-center gap-1">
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
                <div key={e.id} className="flex items-center justify-between px-3 py-2 rounded border border-[#1a3a6e] bg-[#03142d] text-xs text-[#c8dcf8]">
                  <span>{e.name}</span>
                  <button onClick={() => setEvents(p => p.filter(x => x.id !== e.id))}
                    className="text-[10px] text-[#ef4444] hover:underline">删除</button>
                </div>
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
            <div className="space-y-1.5">
              {SCRIPT_EVENT_TYPES.map(ev => (
                <div key={ev.key} className="flex items-center gap-2">
                  <span className="text-[10px] text-[#8ba8c8] w-24 shrink-0">{ev.label}</span>
                  <select
                    value={eventBindings[ev.key] ?? ''}
                    onChange={e => onSetEventBinding(ev.key, e.target.value)}
                    className="flex-1 bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]">
                    <option value="">-- 未绑定 --</option>
                    {scriptFunctions.map(fn => (
                      <option key={fn} value={fn}>{fn}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
          {Object.values(eventBindings).some(v => v) && (
            <div className="flex flex-wrap gap-1 pt-1">
              {SCRIPT_EVENT_TYPES.filter(ev => eventBindings[ev.key]).map(ev => (
                <span key={ev.key} className="px-1.5 py-0.5 rounded text-[9px] bg-[#1677ff]/15 text-[#4a9eff] border border-[#1677ff]/30">
                  {ev.label} → {eventBindings[ev.key]}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

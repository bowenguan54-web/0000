import { useState } from 'react';
import {
  Plus, X, Zap, Info, FileBox, Search, Code2, ChevronDown,
} from 'lucide-react';
import type { CanvasElement } from './editorTypes';
import { parseFunctionNames } from './editorTypes';

// ── Constants ─────────────────────────────────────────────────
export const PRESET_HOTKEYS = [
  'F1','F2','F3','F4','F5',
  'Ctrl+S','Ctrl+D','Ctrl+Z',
  'Space','Esc',
];

export const CONTAINER_SUBTYPES = ['trigger-tabs','select-dropdown','select-radio','select-checkbox','trigger-pager','marquee-text','carousel-list','basic-list'];
export const CONTAINER_SUBTYPE_LABEL: Record<string, string> = {
  'trigger-tabs': '标签页', 'select-dropdown': '下拉选择器', 'select-radio': '单选组',
  'select-checkbox': '多选组', 'trigger-pager': '分页器', 'marquee-text': '弹幕文字',
  'carousel-list': '轮播列表', 'basic-list': '基础列表',
};
export const SAMPLE_CHILD_OBJECTS: Record<string, string[]> = {
  'trigger-tabs': ['选项卡1','选项卡2','选项卡3'],
  'select-dropdown': ['选项A','选项B','选项C','选项D'],
  'select-radio': ['单选项1','单选项2','单选项3'],
  'select-checkbox': ['复选项1','复选项2','复选项3'],
  'trigger-pager': ['首页','上一页','下一页','末页'],
  'marquee-text': ['内容片段1','内容片段2'],
  'carousel-list': ['列表项1','列表项2','列表项3'],
  'basic-list': ['行1','行2','行3'],
};

// ── Types ──────────────────────────────────────────────────────
interface IxAction { id: string; type: string; }
interface IxEventState {
  trigger: string; category: 'mouse'|'keyboard'; hotkey?: string;
  childObjectId?: string; actions: IxAction[]; activeActionId: string;
}

// ── InteractionEditor ─────────────────────────────────────────
export function InteractionEditor({ mode, events, onChange, onClose, allElements, allElementScripts, el }: {
  mode: 'interaction' | 'basic' | 'advanced';
  events: { id: string; name: string }[];
  onChange: (e: { id: string; name: string }[]) => void;
  onClose: () => void;
  allElements?: Array<{ id: string; name: string }>;
  allElementScripts?: Record<string, string>;
  el?: CanvasElement;
}) {
  const [selectedEvt, setSelectedEvt] = useState<string | null>(events[0]?.id || null);
  const [animType, setAnimType] = useState('渐显');
  const [selectedScriptIds, setSelectedScriptIds] = useState<string[]>([]);
  const [eventState, setEventState] = useState<Record<string, IxEventState>>({});
  const [customHotkeys, setCustomHotkeys] = useState<string[]>([]);
  const [hotkeyEditing, setHotkeyEditing] = useState(false);
  const [hotkeyInput, setHotkeyInput] = useState('');
  const [hotkeyError, setHotkeyError] = useState<string | null>(null);

  const mouseTriggers = ['单击', '双击', '鼠标移入', '鼠标移出', '请求数据（控件数据更新）', '定时执行'];
  const isContainerEl = !!(el?.subtype && CONTAINER_SUBTYPES.includes(el.subtype));
  const childObjects = isContainerEl ? (SAMPLE_CHILD_OBJECTS[el!.subtype!] || []) : [];
  const actions = ['显示', '隐藏', '显隐切换', '设置动画', '变换动画', '清除动画', '弹窗显示', '滤镜', '跳转大屏页面', '跳转新地址', '请求数据', '更新组件样式', '重新渲染组件', '聚焦3D组件视角', '播放帧动画', '暂停帧动画', '绑定脚本'];
  const animTypes = ['渐显', '向右进入', '向左进入', '向上进入', '向下进入', '向右长距离进入'];

  const ensureState = (id: string): IxEventState => {
    if (eventState[id]) return eventState[id];
    const init: IxEventState = {
      trigger: '单击', category: 'mouse',
      actions: [{ id: 'a_' + Math.random().toString(36).slice(2,8), type: '显示' }],
      activeActionId: '',
    };
    init.activeActionId = init.actions[0].id;
    setEventState(s => ({ ...s, [id]: init }));
    return init;
  };

  const cur = selectedEvt ? ensureState(selectedEvt) : null;

  const updateCur = (patch: Partial<IxEventState>) => {
    if (!selectedEvt || !cur) return;
    setEventState(s => ({ ...s, [selectedEvt]: { ...cur, ...patch } }));
  };

  const usedHotkeys = new Set(
    Object.entries(eventState)
      .filter(([id, st]) => id !== selectedEvt && st.category === 'keyboard' && st.hotkey)
      .map(([, st]) => st.hotkey!)
  );

  const addEvent = () => {
    const id = 'ev_' + Math.random().toString(36).slice(2, 8);
    const name = `交互${events.length + 1}-单击`;
    const next = [...events, { id, name }];
    onChange(next);
    setSelectedEvt(id);
  };

  const addAction = () => {
    if (!cur) return;
    const id = 'a_' + Math.random().toString(36).slice(2,8);
    const next = [...cur.actions, { id, type: '显示' }];
    updateCur({ actions: next, activeActionId: id });
  };
  const removeAction = (id: string) => {
    if (!cur) return;
    const next = cur.actions.filter(a => a.id !== id);
    if (next.length === 0) return;
    updateCur({ actions: next, activeActionId: cur.activeActionId === id ? next[0].id : cur.activeActionId });
  };
  const setActionType = (type: string) => {
    if (!cur) return;
    const next = cur.actions.map(a => a.id === cur.activeActionId ? { ...a, type } : a);
    updateCur({ actions: next });
  };

  const activeAction = cur?.actions.find(a => a.id === cur.activeActionId);

  if (mode === 'basic' || mode === 'advanced') {
    return <CodeEventsEditor mode={mode} onClose={onClose} />;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={onClose}>
      <div className="w-[1000px] h-[640px] rounded-lg bg-[#0a1f3e] border border-[#1a3a6e] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="h-10 px-4 flex items-center border-b border-[#1a3a6e]">
          <span className="text-sm text-[#e8f4ff]">交互编辑器</span>
        </div>

        {/* Event tabs */}
        <div className="flex items-center gap-1 px-3 py-1.5 border-b border-[#1a3a6e] overflow-x-auto">
          <span className="text-[11px] text-[#4a6a96] mr-1">事件</span>
          <Zap className="w-3 h-3 text-[#4a9eff] mr-1" />
          {events.map(e => (
            <div key={e.id} onClick={() => setSelectedEvt(e.id)}
              className={`group h-7 px-2 rounded-t flex items-center gap-1.5 cursor-pointer text-xs whitespace-nowrap
                ${selectedEvt === e.id ? 'bg-[#1677ff]/20 text-[#4a9eff] border-t border-x border-[#1677ff]/40' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>
              <span className="truncate max-w-[140px]">{e.name}</span>
              <X className="w-3 h-3 text-[#4a6a96] hover:text-[#ff4d4f]"
                onClick={(ev) => { ev.stopPropagation(); onChange(events.filter(x => x.id !== e.id)); setEventState(s => { const c = {...s}; delete c[e.id]; return c; }); }} />
            </div>
          ))}
          <button onClick={addEvent} className="ml-1 w-6 h-6 rounded bg-[#1677ff]/10 border border-[#1677ff]/30 text-[#4a9eff] flex items-center justify-center">
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {!cur ? (
            <div className="flex-1 flex flex-col items-center justify-center text-[#4a6a96]">
              <FileBox className="w-20 h-20 opacity-40 mb-2" />
              <span className="text-xs mb-3">暂无事件</span>
              <button onClick={addEvent} className="px-4 h-7 rounded text-xs text-white bg-[#1677ff]">新增事件</button>
            </div>
          ) : (
            <>
              {/* Type column */}
              <div className="w-52 border-r border-[#1a3a6e] flex flex-col">
                {isContainerEl && (
                  <div className={`px-3 py-2 border-b space-y-1.5 ${el?.subtype === 'trigger-tabs' ? 'border-[#06b6d4]/30 bg-[#06b6d4]/5' : 'border-[#1a3a6e]'}`}>
                    <div className="flex items-center gap-1">
                      {el?.subtype === 'trigger-tabs' && (
                        <span className="text-[10px] text-[#06b6d4]">▤</span>
                      )}
                      <span className={`text-[10px] ${el?.subtype === 'trigger-tabs' ? 'text-[#06b6d4]' : 'text-[#4a6a96]'}`}>
                        对象
                      </span>
                      <span className={`text-[10px] ${el?.subtype === 'trigger-tabs' ? 'text-[#06b6d4]/70' : 'text-[#4a6a96]'}`}>
                        ({CONTAINER_SUBTYPE_LABEL[el!.subtype!] || '组件'})
                      </span>
                    </div>
                    <select
                      value={cur.childObjectId ?? ''}
                      onChange={(e) => updateCur({ childObjectId: e.target.value })}
                      className={`w-full h-7 rounded px-2 text-[11px] text-[#c8dcf8] bg-[#03142d] outline-none ${el?.subtype === 'trigger-tabs' ? 'border border-[#06b6d4]/40 focus:border-[#06b6d4]' : 'border border-[#1a3a6e] focus:border-[#1677ff]'}`}
                    >
                      <option value="">请选择{el?.subtype === 'trigger-tabs' ? '选项卡' : '对象'}</option>
                      {childObjects.map((o, i) => <option key={i} value={String(i)}>{o}</option>)}
                    </select>
                  </div>
                )}
                <div className="px-3 py-2 text-[11px] text-[#4a6a96] border-b border-[#1a3a6e]">类型</div>
                <div className="flex border-b border-[#1a3a6e]">
                  {(['mouse','keyboard'] as const).map(c => (
                    <button key={c} onClick={() => updateCur({ category: c, trigger: c === 'mouse' ? '单击' : 'keyboard' })}
                      className={`flex-1 h-8 text-xs ${cur.category === c ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
                      {c === 'mouse' ? '鼠标' : '键盘'}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto">
                  {cur.category === 'mouse' ? (
                    mouseTriggers.map(t => (
                      <button key={t} onClick={() => updateCur({ trigger: t })}
                        className={`w-full px-3 py-2 text-left text-xs ${cur.trigger === t ? 'bg-[#1677ff]/15 text-[#4a9eff]' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>
                        {t}
                      </button>
                    ))
                  ) : (
                    <div className="px-2 py-2 grid grid-cols-2 gap-1">
                      {[...PRESET_HOTKEYS, ...customHotkeys].map(hk => {
                        const used = usedHotkeys.has(hk);
                        const sel = cur.hotkey === hk;
                        return (
                          <button key={hk} disabled={used} onClick={() => updateCur({ hotkey: hk })}
                            className={`h-7 rounded text-[10px] truncate
                              ${used
                                ? 'bg-[#0a1830] text-[#3a4a66] border border-[#1a3a6e]/40 cursor-not-allowed'
                                : sel
                                  ? 'bg-[#1677ff]/20 text-[#4a9eff] border border-[#1677ff]/50'
                                  : 'bg-[#03142d] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff]/50'}`}>
                            {hk}
                          </button>
                        );
                      })}
                      {hotkeyEditing ? (
                        <input
                          autoFocus
                          value={hotkeyInput}
                          onChange={(e) => { setHotkeyInput(e.target.value); setHotkeyError(null); }}
                          onBlur={() => {
                            const v = hotkeyInput.trim();
                            if (!v) { setHotkeyEditing(false); setHotkeyInput(''); return; }
                            const allKeys = [...PRESET_HOTKEYS, ...customHotkeys];
                            if (!/^([A-Za-z0-9]+|(?:Ctrl|Shift|Alt|Meta)(?:\+(?:Ctrl|Shift|Alt|Meta))*\+[A-Za-z0-9]+)$/i.test(v)) {
                              setHotkeyError('格式无效'); return;
                            }
                            if (allKeys.includes(v)) { setHotkeyError('快捷键已存在'); return; }
                            setCustomHotkeys(prev => [...prev, v]);
                            updateCur({ hotkey: v });
                            setHotkeyEditing(false); setHotkeyInput(''); setHotkeyError(null);
                          }}
                          placeholder="如 Ctrl+K"
                          className="h-7 col-span-2 rounded px-2 text-[10px] text-[#c8dcf8] bg-[#03142d] border border-[#1677ff]/50 outline-none"
                        />
                      ) : (
                        <button onClick={() => { setHotkeyEditing(true); setHotkeyError(null); }}
                          className="h-7 rounded text-[10px] text-[#4a9eff] bg-[#1677ff]/10 border border-dashed border-[#1677ff]/40 hover:bg-[#1677ff]/20">
                          + 自定义
                        </button>
                      )}
                      {hotkeyError && (
                        <div className="col-span-2 text-[10px] text-[#ff4d4f]">{hotkeyError}</div>
                      )}
                    </div>
                  )}
                </div>
                <div className="border-t border-[#1a3a6e] p-2 space-y-1">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-[#4a6a96]">自定义条件判断</span>
                    <Info className="w-3 h-3 text-[#4a6a96]" />
                  </div>
                  <button className="w-full h-6 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10">弹窗编辑</button>
                  <pre className="text-[10px] text-[#c8dcf8] bg-[#03142d] border border-[#1a3a6e] rounded p-1.5 leading-4 min-h-[80px]">
{`async filter (dataset, eventData) {
  return true
}`}
                  </pre>
                </div>
              </div>

              {/* Action column */}
              <div className="flex-1 flex flex-col min-w-0">
                <div className="px-3 py-1.5 flex items-center gap-1 border-b border-[#1a3a6e] overflow-x-auto">
                  <span className="text-[11px] text-[#4a6a96] mr-1">动作</span>
                  <Zap className="w-3 h-3 text-[#4a9eff] mr-1" />
                  {cur.actions.map((a, i) => (
                    <div key={a.id} onClick={() => updateCur({ activeActionId: a.id })}
                      className={`h-7 px-2 rounded-t flex items-center gap-1.5 cursor-pointer text-xs whitespace-nowrap
                        ${cur.activeActionId === a.id ? 'bg-[#1677ff]/20 text-[#4a9eff] border-t border-x border-[#1677ff]/40' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>
                      <span>动作{i+1}-{a.type}</span>
                      {cur.actions.length > 1 && (
                        <X className="w-3 h-3 text-[#4a6a96] hover:text-[#ff4d4f]"
                          onClick={(ev) => { ev.stopPropagation(); removeAction(a.id); }} />
                      )}
                    </div>
                  ))}
                  <button onClick={addAction} className="ml-1 w-6 h-6 rounded bg-[#1677ff]/10 border border-[#1677ff]/30 text-[#4a9eff] flex items-center justify-center">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex-1 flex overflow-hidden">
                  <div className="w-32 border-r border-[#1a3a6e] flex flex-col">
                    <div className="px-2 py-1.5 flex items-center gap-1 border-b border-[#1a3a6e]">
                      <span className="text-[10px] text-[#4a6a96]">执行动作</span>
                      <Search className="w-3 h-3 text-[#4a6a96] ml-auto" />
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      {actions.map(a => (
                        <button key={a} onClick={() => setActionType(a)}
                          className={`w-full px-2 py-1.5 text-left text-xs ${activeAction?.type === a ? 'bg-[#1677ff]/15 text-[#4a9eff]' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>{a}</button>
                      ))}
                    </div>
                  </div>
                  <div className="flex-1 p-3 space-y-3 overflow-y-auto">
                    {activeAction && (() => {
                      const action = activeAction.type;
                      if (action === '绑定脚本') {
                        const flatScripts = (allElements ?? []).flatMap(el => {
                          const fns = parseFunctionNames(allElementScripts?.[el.id] ?? '');
                          return fns.map(fn => ({ key: `${el.id}::${fn}`, elName: el.name, fn }));
                        });
                        return (
                          <div className="space-y-2 rounded bg-[#f97316]/5 border border-[#f97316]/20 p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <Code2 className="w-3.5 h-3.5 text-[#f97316]" />
                                <span className="text-xs text-[#f97316]">选择脚本（可多选）</span>
                              </div>
                              <span className="text-[10px] text-[#4a6a96]">已选 {selectedScriptIds.length}</span>
                            </div>
                            {flatScripts.length === 0 ? (
                              <div className="px-2 py-3 rounded bg-[#03142d] border border-[#1a3a6e] text-[10px] text-[#4a6a96] text-center">
                                暂无脚本，请先在「脚本」tab 编写后使用
                              </div>
                            ) : (
                              <div className="space-y-1 max-h-56 overflow-y-auto">
                                {flatScripts.map((s, i) => {
                                  const checked = selectedScriptIds.includes(s.key);
                                  return (
                                    <label key={s.key}
                                      className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer border ${checked ? 'bg-[#f97316]/10 border-[#f97316]/40' : 'bg-[#03142d] border-[#1a3a6e] hover:border-[#f97316]/30'}`}>
                                      <input type="checkbox" checked={checked}
                                        onChange={() => setSelectedScriptIds(prev => checked ? prev.filter(k => k !== s.key) : [...prev, s.key])}
                                        className="accent-[#f97316] w-3 h-3" />
                                      <span className="text-[11px] text-[#f97316]">脚本{i + 1}</span>
                                      <span className="text-[11px] text-[#e8f4ff] truncate">{s.fn}()</span>
                                      <span className="text-[10px] text-[#4a6a96] ml-auto truncate">{s.elName}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }
                      const single = ['弹窗显示', '更新组件样式'].includes(action);
                      const none = ['跳转大屏页面', '跳转新地址', '播放帧动画', '暂停帧动画'].includes(action);
                      return (
                        <>
                          {!none && (
                            <div>
                              <div className="text-[11px] text-[#4a6a96] mb-1">{single ? '选择目标组件（单选）' : '多选关联组件（支持选择常显页面内容）'}</div>
                              <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
                                <option>请选择</option>
                              </select>
                            </div>
                          )}
                          <ActionConfig action={action} animType={animType} setAnimType={setAnimType} animTypes={animTypes} />
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="h-12 px-4 flex items-center border-t border-[#1a3a6e]">
          <div className="flex items-center gap-2 text-[11px] text-[#4a6a96]">
            <Info className="w-3 h-3" />说明 请在预览页面查看结果
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff]">取消</button>
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-white bg-[#1677ff]">确认</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── CodeEventsEditor ──────────────────────────────────────────
function CodeEventsEditor({ mode, onClose }: { mode: 'basic' | 'advanced'; onClose: () => void }) {
  const basicTabs = [
    { k: 'click', label: '单击-click', sig: 'click(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
    { k: 'dblclick', label: '双击-dblclick', sig: 'dblclick(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
    { k: 'mouseenter', label: '鼠标移入-mouseenter', sig: 'mouseenter(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
    { k: 'mouseleave', label: '鼠标移出-mouseleave', sig: 'mouseleave(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
  ];
  const advTabs = [
    { k: 'mounted', label: '渲染之后 -vnodeMounted', sig: 'vnodeMounted(e, components, echarts, node_modules)', hint: '提示：此时操作 DOM 已被挂载' },
    { k: 'before', label: '渲染之前 -vnodeBeforeMount', sig: 'vnodeBeforeMount(e, components, echarts, node_modules)', hint: '提示：此时操作 DOM 未被挂载' },
  ];
  const tabs = mode === 'basic' ? basicTabs : advTabs;
  const [active, setActive] = useState(tabs[0].k);
  const [side, setSide] = useState<'result' | 'vars' | 'cases'>('result');
  const cur = tabs.find(t => t.k === active)!;

  const cases = [
    { title: '案例1：图表点击事件' }, { title: '案例2：自定义tooltip' },
    { title: '案例3：交互高亮' }, { title: '案例4：联动其它图表' },
    { title: '案例5：动态更新数据' }, { title: '案例6：设置文字依次点击事件' },
    { title: '案例7：修改图表 tooltip' },
  ];
  const expandedCase = '案例8：添加【轮播列表】样式';
  const sampleCode = `const scoped = this.subTree.scopeId
function loadStyleString(css) {
  let style = document.createElement('style')
  style.type = 'text/css'
  style.appendChild(document.createTextNode(css))
  let head = document.getElementsByTagName('head')[0]
  head.appendChild(style)
}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={onClose}>
      <div className="w-[1100px] h-[640px] rounded-lg bg-[#0a1f3e] border border-[#1a3a6e] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="h-10 px-4 flex items-center border-b border-[#1a3a6e]">
          <span className="text-sm text-[#e8f4ff]">{mode === 'basic' ? '基础事件编辑器' : '高级事件编辑器'}</span>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 border-r border-[#1a3a6e]">
            <div className="flex items-center gap-1 px-2 pt-2 border-b border-[#1a3a6e]">
              {tabs.map(t => (
                <button key={t.k} onClick={() => setActive(t.k)}
                  className={`px-3 h-7 text-xs rounded-t border-b-2 ${active === t.k ? 'text-[#4a9eff] border-[#1677ff] bg-[#1677ff]/10' : 'text-[#8ba8c8] border-transparent hover:text-[#c8dcf8]'}`}>
                  {t.label}
                </button>
              ))}
              <span className="ml-auto text-[11px] text-[#faad14] pr-2">{cur.hint}</span>
            </div>
            <div className="flex-1 overflow-auto bg-[#03142d] p-3 font-mono text-[11px] leading-5">
              <div className="text-[#a855f7]">async function <span className="text-[#4a9eff]">{cur.sig.split('(')[0]}</span>({cur.sig.split('(')[1]} {'{'}</div>
              <div className="text-[#c8dcf8] pl-4">&nbsp;</div>
              <div className="text-[#c8dcf8]">{'}'}</div>
            </div>
          </div>

          <div className="w-[300px] flex flex-col">
            <div className="flex items-center border-b border-[#1a3a6e]">
              <button onClick={() => setSide('result')} className={`flex-1 h-8 text-xs ${side === 'result' ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8]'}`}>验证结果</button>
              <button onClick={() => setSide('vars')} className={`flex-1 h-8 text-xs ${side === 'vars' ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8]'}`}>变量说明</button>
              {mode === 'advanced' && (
                <button onClick={() => setSide('cases')} className={`flex-1 h-8 text-xs ${side === 'cases' ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8]'}`}>介绍案例</button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[11px] text-[#c8dcf8]">
              {side === 'result' && (
                <>
                  {['错误函数', '错误信息', '堆栈信息'].map(l => (
                    <div key={l}>
                      <button className="flex items-center gap-1 text-[#c8dcf8]">{l} <ChevronDown className="w-3 h-3" /></button>
                      <div className="mt-1 px-2 py-1.5 rounded bg-[#03142d] border border-[#1a3a6e] text-[#4a6a96]">暂无</div>
                    </div>
                  ))}
                </>
              )}
              {side === 'vars' && (
                <div className="space-y-2 text-[#8ba8c8]">
                  <div><span className="text-[#4a9eff]">mouseEvent</span>：鼠标事件对象</div>
                  <div><span className="text-[#4a9eff]">components</span>：当前组件实例数组</div>
                  {mode === 'advanced' && <>
                    <div><span className="text-[#4a9eff]">echarts</span>：ECharts 实例引用</div>
                    <div><span className="text-[#4a9eff]">node_modules</span>：可用第三方依赖集合</div>
                  </>}
                </div>
              )}
              {side === 'cases' && mode === 'advanced' && (
                <div className="space-y-1">
                  {cases.map(c => (
                    <button key={c.title} className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-[#1677ff]/10 text-[#c8dcf8]">
                      <span>{c.title}</span><ChevronDown className="w-3 h-3 -rotate-90" />
                    </button>
                  ))}
                  <div className="rounded border border-[#1677ff]/30 bg-[#1677ff]/5">
                    <button className="w-full flex items-center justify-between px-2 py-1.5 text-[#4a9eff]">
                      <span>{expandedCase}</span><ChevronDown className="w-3 h-3" />
                    </button>
                    <div className="px-2 pb-2 text-[10px] text-[#8ba8c8]">
                      <div className="mb-1">通过样式控制实现轮播效果</div>
                      <pre className="bg-[#03142d] border border-[#1a3a6e] rounded p-2 leading-4 whitespace-pre-wrap break-words text-[#c8dcf8]">{sampleCode}</pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="h-12 px-4 flex items-center border-t border-[#1a3a6e]">
          <div className="flex items-center gap-2 text-[11px] text-[#4a6a96]">
            <Info className="w-3 h-3" />
            {mode === 'basic' ? '说明 编写方式同正常 JavaScript 写法' : '说明 通过提供的参数可为图表增加定制化的tooltip、交互事件等等'}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff]">取消</button>
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-white bg-[#1677ff]">保存</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── ActionConfig ──────────────────────────────────────────────
export function ActionConfig({ action, animType, setAnimType, animTypes }: { action: string; animType: string; setAnimType: (s: string) => void; animTypes: string[] }) {
  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-[#c8dcf8] w-16 shrink-0">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
  const Sel = ({ value, onChange, opts }: { value?: string; onChange?: (v: string) => void; opts: string[] }) => (
    <select value={value} onChange={e => onChange?.(e.target.value)}
      className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
      {opts.map(o => <option key={o}>{o}</option>)}
    </select>
  );
  const Num = ({ v, suffix }: { v: number; suffix?: string }) => (
    <div className="relative">
      <input type="number" defaultValue={v} className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
      {suffix && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{suffix}</span>}
    </div>
  );
  const Chk = ({ defaultChecked }: { defaultChecked?: boolean }) => (
    <label className="flex items-center gap-1 text-[11px] text-[#c8dcf8]">
      <input type="checkbox" defaultChecked={defaultChecked} className="accent-[#1677ff]" />启用
    </label>
  );
  const curves = ['匀速', '缓入', '缓出', '缓入缓出'];

  if (action === '显示') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">显示配置</div>
      <Row label="动画应用"><Chk defaultChecked /></Row>
      <Row label="动画类型"><Sel value={animType} onChange={setAnimType} opts={animTypes} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '隐藏') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">隐藏配置</div>
      <Row label="动画应用"><Chk defaultChecked /></Row>
      <Row label="动画类型"><Sel opts={['渐隐', '向左退出', '向右退出', '向上退出', '向下退出']} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '显隐切换') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">显隐切换配置</div>
      <Row label="动画应用"><Chk defaultChecked /></Row>
      <Row label="进入动画"><Sel opts={animTypes} /></Row>
      <Row label="离开动画"><Sel opts={['渐隐', '向左退出', '向右退出']} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '设置动画') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">设置动画配置</div>
      <Row label="循环播放"><Chk /></Row>
      <Row label="动画类型"><Sel opts={['渐隐渐显', '心跳', '抖动', '弹跳', '旋转']} /></Row>
      <Row label="交替方向"><Sel opts={['默认', '正向', '反向', '交替']} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '变换动画') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">变换动画配置</div>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2"><span className="text-[11px] text-[#c8dcf8]">循环更新</span><Chk /></div>
        <div className="flex items-center gap-2"><span className="text-[11px] text-[#c8dcf8]">来回展示</span><Chk /></div>
        <div className="flex items-center gap-2"><span className="text-[11px] text-[#c8dcf8]">延迟</span><div className="w-20"><Num v={0} suffix="秒" /></div></div>
      </div>
      <div className="flex items-center gap-2 pt-2">
        <span className="text-[11px] text-[#c8dcf8]">变换列表</span>
        <button className="w-5 h-5 rounded bg-[#1677ff]/10 border border-[#1677ff]/30 text-[#4a9eff] flex items-center justify-center"><Plus className="w-3 h-3" /></button>
      </div>
    </>;
  }
  if (action === '清除动画') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">清除动画配置</div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '弹窗显示') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">弹窗显示配置</div>
      <div className="text-[11px] text-[#c8dcf8]">全局样式 Class：<span className="text-[#4a9eff]">.go-popover-box</span></div>
      <Row label="弹出位置"><Sel opts={['自动', '上方', '下方', '左侧', '右侧']} /></Row>
      <Row label="背景色">
        <div className="flex items-center gap-1 px-2 h-7 rounded bg-[#03142d] border border-[#1a3a6e]">
          <div className="w-4 h-4 rounded" style={{ background: 'rgba(72,72,78,1)' }} />
          <span className="text-[11px] text-[#e8f4ff]">rgba(72, 72, 78, 1)</span>
        </div>
      </Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '滤镜') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">滤镜配置</div>
      <div className="flex items-start gap-2">
        <span className="text-[11px] text-[#c8dcf8] w-16 shrink-0 pt-1">设置</span>
        <div className="flex-1 space-y-2">
          <input type="range" min={0} max={360} defaultValue={0} className="w-full"
            style={{ background: 'linear-gradient(90deg,#06b6d4,#3b82f6,#a855f7,#ec4899,#ef4444,#f59e0b,#eab308,#22c55e,#06b6d4)', borderRadius: 4, height: 6, appearance: 'none' }} />
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-[#8ba8c8]">色相：0deg</span>
            <span className="text-[10px] text-[#8ba8c8]">底色</span>
            <div className="w-5 h-4 rounded bg-[#1677ff] border border-[#1a3a6e]" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['饱和度', '对比度', '亮度'].map(l => (
              <div key={l} className="space-y-1">
                <input type="range" min={0} max={200} defaultValue={100} className="w-full accent-[#1677ff]" />
                <div className="flex items-center border border-[#1a3a6e] rounded h-6 bg-[#03142d]">
                  <input type="number" defaultValue={1} className="flex-1 w-0 bg-transparent text-[11px] text-center text-[#e8f4ff] outline-none" />
                  <button className="px-1 text-[#8ba8c8] text-[11px]">−</button>
                  <button className="px-1 text-[#8ba8c8] text-[11px]">+</button>
                </div>
                <div className="text-[10px] text-[#8ba8c8] text-center">{l}：100%</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '跳转大屏页面') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">跳转大屏页面配置</div>
      <Row label="选择大屏"><Sel opts={['请选择大屏', '大屏1', '大屏2']} /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '跳转新地址') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">跳转新地址配置</div>
      <div className="flex items-start gap-2">
        <span className="text-[11px] text-[#c8dcf8] w-16 shrink-0 pt-1">链接地址</span>
        <textarea rows={3} placeholder="请输入内容" className="flex-1 px-2 py-1 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none resize-none" />
      </div>
      <div className="flex items-center gap-2 pl-[72px]">
        <label className="flex items-center gap-1 text-[11px] text-[#c8dcf8]">
          <input type="checkbox" defaultChecked className="accent-[#1677ff]" />打开新页面
        </label>
      </div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  return <>
    <div className="text-[11px] text-[#4a6a96]">{action}配置</div>
    <Row label="延迟"><Num v={0} suffix="秒" /></Row>
  </>;
}

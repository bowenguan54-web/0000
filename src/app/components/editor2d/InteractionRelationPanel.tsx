import { useState } from 'react';
import {
  Plus, Trash2, GitBranch, Eye, EyeOff, ChevronDown,
  ChevronRight, Zap, MousePointer2, Clock, Database,
  AlertCircle, Code2
} from 'lucide-react';

// ── Utility ──────────────────────────────────────────────────────
function parseFunctionNames(code: string): string[] {
  if (!code) return [];
  const names: string[] = [];
  for (const m of code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)) names.push(m[1]);
  for (const m of code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/g)) names.push(m[1]);
  return [...new Set(names)];
}

// 交互关系定义类型
export interface InteractionRelation {
  id: string;
  name: string;
  enabled: boolean;
  sourceId: string;      // 源组件ID
  sourceName: string;    // 源组件名称
  trigger: TriggerConfig;
  actions: ActionConfig[];
}

export interface TriggerConfig {
  type: 'click' | 'dblclick' | 'hover' | 'dataChange' | 'condition' | 'timer';
  condition?: string;    // JS表达式
  interval?: number;     // 定时器间隔(ms)
  dataField?: string;    // 监听的数据字段
}

export interface ActionConfig {
  id: string;
  type: 'show' | 'hide' | 'toggle' | 'setData' | 'animate' | 'script' | 'navigate';
  targetId?: string;     // 目标组件ID
  targetName?: string;   // 目标组件名称
  params?: Record<string, any>;
  delay?: number;        // 延迟执行(ms)
  // 绑定脚本专用
  scriptElementId?: string;   // 目标要素 ID（其脚本所在组件）
  scriptFunction?: string;    // 要调用的函数名
  scriptIds?: string[];       // 多选脚本：格式 elementId::fnName
}

interface InteractionRelationPanelProps {
  elements: Array<{ id: string; name: string; type: string }>;
  relations: InteractionRelation[];
  onUpdateRelations: (relations: InteractionRelation[]) => void;
  onShowRelationGraph: () => void;
  /** elementId → script source, used to list callable functions for 绑定脚本 */
  elementScripts?: Record<string, string>;
}

const TRIGGER_TYPES = [
  { key: 'click' as const,      label: '点击',      icon: MousePointer2, color: '#4a9eff' },
  { key: 'dblclick' as const,   label: '双击',      icon: MousePointer2, color: '#1677ff' },
  { key: 'hover' as const,      label: '鼠标悬停',   icon: MousePointer2, color: '#06b6d4' },
  { key: 'dataChange' as const, label: '数据变化',   icon: Database,      color: '#22c55e' },
  { key: 'condition' as const,  label: '条件判断',   icon: AlertCircle,   color: '#eab308' },
  { key: 'timer' as const,      label: '定时器',     icon: Clock,         color: '#a855f7' },
];

const ACTION_TYPES = [
  { key: 'show' as const,     label: '显示组件',   icon: Eye,       color: '#22c55e' },
  { key: 'hide' as const,     label: '隐藏组件',   icon: EyeOff,    color: '#ef4444' },
  { key: 'toggle' as const,   label: '切换显示',   icon: Eye,       color: '#06b6d4' },
  { key: 'setData' as const,  label: '设置数据',   icon: Database,  color: '#4a9eff' },
  { key: 'animate' as const,  label: '执行动画',   icon: Zap,       color: '#a855f7' },
  { key: 'script' as const,   label: '绑定脚本',   icon: Code2,     color: '#f97316' },
  { key: 'navigate' as const, label: '页面跳转',   icon: GitBranch, color: '#8ba8c8' },
];

export function InteractionRelationPanel({
  elements,
  relations,
  onUpdateRelations,
  onShowRelationGraph,
  elementScripts = {},
}: InteractionRelationPanelProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [editingRelation, setEditingRelation] = useState<InteractionRelation | null>(null);

  const addRelation = () => {
    const newRelation: InteractionRelation = {
      id: `rel-${Date.now()}`,
      name: `交互关系 ${relations.length + 1}`,
      enabled: true,
      sourceId: elements[0]?.id || '',
      sourceName: elements[0]?.name || '',
      trigger: { type: 'click' },
      actions: [],
    };
    onUpdateRelations([...relations, newRelation]);
    setEditingRelation(newRelation);
  };

  const deleteRelation = (id: string) => {
    onUpdateRelations(relations.filter(r => r.id !== id));
    if (editingRelation?.id === id) setEditingRelation(null);
  };

  const toggleRelation = (id: string) => {
    onUpdateRelations(relations.map(r =>
      r.id === id ? { ...r, enabled: !r.enabled } : r
    ));
  };

  const updateRelation = (updated: InteractionRelation) => {
    onUpdateRelations(relations.map(r => r.id === updated.id ? updated : r));
    setEditingRelation(updated);
  };

  const addAction = (relationId: string) => {
    const relation = relations.find(r => r.id === relationId);
    if (!relation) return;

    const newAction: ActionConfig = {
      id: `act-${Date.now()}`,
      type: 'show',
      targetId: elements[0]?.id || '',
      targetName: elements[0]?.name || '',
    };

    const updated = {
      ...relation,
      actions: [...relation.actions, newAction],
    };
    updateRelation(updated);
  };

  const deleteAction = (relationId: string, actionId: string) => {
    const relation = relations.find(r => r.id === relationId);
    if (!relation) return;

    updateRelation({
      ...relation,
      actions: relation.actions.filter(a => a.id !== actionId),
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* 头部工具栏 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#1a3a6e]">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#4a9eff]" />
          <span className="text-xs text-[#c8dcf8]">交互关系</span>
          <span className="text-[10px] text-[#4a6a96]">({relations.length})</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onShowRelationGraph}
            className="px-2 h-6 rounded text-[10px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff]/50 hover:text-[#4a9eff] transition-all">
            关系图
          </button>
          <button
            onClick={addRelation}
            className="px-2 h-6 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10 hover:bg-[#1677ff]/20 transition-all flex items-center gap-1">
            <Plus className="w-3 h-3" />
            新建
          </button>
        </div>
      </div>

      {/* 关系列表 */}
      <div className="flex-1 overflow-y-auto">
        {relations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[#4a6a96]">
            <GitBranch className="w-14 h-14 mb-2 opacity-40" />
            <span className="text-xs mb-3">暂无交互关系</span>
            <button
              onClick={addRelation}
              className="px-3 h-7 rounded text-xs text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10 hover:bg-[#1677ff]/20">
              创建第一个交互关系
            </button>
          </div>
        ) : (
          <div className="p-2 space-y-2">
            {relations.map(relation => {
              const expanded = expandedIds.has(relation.id);
              const trigger = TRIGGER_TYPES.find(t => t.key === relation.trigger.type);

              return (
                <div
                  key={relation.id}
                  className={`rounded border transition-all
                    ${editingRelation?.id === relation.id
                      ? 'border-[#1677ff] bg-[#1677ff]/5'
                      : 'border-[#1a3a6e] hover:border-[#1a3a6e]/80'}`}>

                  {/* 关系头部 */}
                  <div className="flex items-center gap-2 px-2 py-2">
                    <button
                      onClick={() => toggleExpand(relation.id)}
                      className="text-[#8ba8c8] hover:text-[#4a9eff]">
                      {expanded ?
                        <ChevronDown className="w-3.5 h-3.5" /> :
                        <ChevronRight className="w-3.5 h-3.5" />
                      }
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <input
                          type="text"
                          value={relation.name}
                          onChange={e => updateRelation({ ...relation, name: e.target.value })}
                          onClick={() => setEditingRelation(relation)}
                          className="flex-1 bg-transparent text-xs text-[#c8dcf8] outline-none border-none px-0 truncate"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-[#4a6a96]">
                        {trigger && (
                          <>
                            <trigger.icon className="w-3 h-3" style={{ color: trigger.color }} />
                            <span>{trigger.label}</span>
                          </>
                        )}
                        <span>·</span>
                        <span>{relation.sourceName}</span>
                        {relation.actions.length > 0 && (
                          <>
                            <span>→</span>
                            <span>{relation.actions.length} 个动作</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => toggleRelation(relation.id)}
                      className={`p-1 rounded transition-all
                        ${relation.enabled
                          ? 'text-[#22c55e] hover:bg-[#22c55e]/10'
                          : 'text-[#4a6a96] hover:bg-[#4a6a96]/10'}`}>
                      {relation.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => deleteRelation(relation.id)}
                      className="p-1 rounded text-[#ef4444] hover:bg-[#ef4444]/10 transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 展开内容 */}
                  {expanded && (
                    <div className="px-2 pb-2 border-t border-[#1a3a6e]/50 mt-1 pt-2">
                      <RelationEditor
                        relation={relation}
                        elements={elements}
                        elementScripts={elementScripts}
                        onUpdate={updateRelation}
                        onAddAction={() => addAction(relation.id)}
                        onDeleteAction={(actionId) => deleteAction(relation.id, actionId)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// 关系编辑器
function RelationEditor({
  relation,
  elements,
  elementScripts,
  onUpdate,
  onAddAction,
  onDeleteAction,
}: {
  relation: InteractionRelation;
  elements: Array<{ id: string; name: string; type: string }>;
  elementScripts: Record<string, string>;
  onUpdate: (relation: InteractionRelation) => void;
  onAddAction: () => void;
  onDeleteAction: (actionId: string) => void;
}) {
  const updateTrigger = (updates: Partial<TriggerConfig>) => {
    onUpdate({
      ...relation,
      trigger: { ...relation.trigger, ...updates },
    });
  };

  const updateAction = (actionId: string, updates: Partial<ActionConfig>) => {
    onUpdate({
      ...relation,
      actions: relation.actions.map(a =>
        a.id === actionId ? { ...a, ...updates } : a
      ),
    });
  };

  return (
    <div className="space-y-3">
      {/* 源组件 */}
      <div className="space-y-1">
        <label className="text-[10px] text-[#4a6a96] tracking-wider">源组件</label>
        <select
          value={relation.sourceId}
          onChange={e => {
            const el = elements.find(el => el.id === e.target.value);
            onUpdate({
              ...relation,
              sourceId: e.target.value,
              sourceName: el?.name || '',
            });
          }}
          className="w-full bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1.5 rounded outline-none focus:border-[#1677ff]">
          {elements.map(el => (
            <option key={el.id} value={el.id}>{el.name} ({el.type})</option>
          ))}
        </select>
      </div>

      {/* 触发条件 */}
      <div className="space-y-1">
        <label className="text-[10px] text-[#4a6a96] tracking-wider">触发条件</label>
        <select
          value={relation.trigger.type}
          onChange={e => updateTrigger({ type: e.target.value as any })}
          className="w-full bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1.5 rounded outline-none focus:border-[#1677ff]">
          {TRIGGER_TYPES.map(t => (
            <option key={t.key} value={t.key}>{t.label}</option>
          ))}
        </select>

        {/* 条件表达式 */}
        {relation.trigger.type === 'condition' && (
          <input
            type="text"
            placeholder="例: data.pressure > 10"
            value={relation.trigger.condition || ''}
            onChange={e => updateTrigger({ condition: e.target.value })}
            className="w-full bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1.5 rounded outline-none focus:border-[#1677ff] mt-1"
          />
        )}

        {/* 定时器间隔 */}
        {relation.trigger.type === 'timer' && (
          <div className="flex items-center gap-2 mt-1">
            <input
              type="number"
              placeholder="1000"
              value={relation.trigger.interval || 1000}
              onChange={e => updateTrigger({ interval: parseInt(e.target.value) || 1000 })}
              className="flex-1 bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1.5 rounded outline-none focus:border-[#1677ff]"
            />
            <span className="text-[10px] text-[#4a6a96]">毫秒</span>
          </div>
        )}

        {/* 数据字段 */}
        {relation.trigger.type === 'dataChange' && (
          <input
            type="text"
            placeholder="例: pressure"
            value={relation.trigger.dataField || ''}
            onChange={e => updateTrigger({ dataField: e.target.value })}
            className="w-full bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[#10px] px-2 py-1.5 rounded outline-none focus:border-[#1677ff] mt-1"
          />
        )}
      </div>

      {/* 执行动作 */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-[10px] text-[#4a6a96] tracking-wider">执行动作</label>
          <button
            onClick={onAddAction}
            className="px-2 h-5 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10 hover:bg-[#1677ff]/20 flex items-center gap-0.5">
            <Plus className="w-2.5 h-2.5" />
            添加
          </button>
        </div>

        {relation.actions.length === 0 ? (
          <div className="text-[10px] text-[#4a6a96] text-center py-2 border border-dashed border-[#1a3a6e] rounded">
            暂无动作
          </div>
        ) : (
          <div className="space-y-1.5">
            {relation.actions.map((action, idx) => {
              // 平铺所有要素的脚本函数为脚本列表
              const flatScripts = elements.flatMap(el => {
                const fns = parseFunctionNames(elementScripts[el.id] ?? '');
                return fns.map(fn => ({ key: `${el.id}::${fn}`, elName: el.name, fn }));
              });
              const selectedScriptIds = action.scriptIds ?? [];

              return (
                <div key={action.id} className="border border-[#1a3a6e] rounded p-2 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#4a6a96] w-8">#{idx + 1}</span>

                    <select
                      value={action.type}
                      onChange={e => updateAction(action.id, {
                        type: e.target.value as any,
                        // reset script fields when switching away
                        scriptElementId: undefined,
                        scriptFunction: undefined,
                      })}
                      className="flex-1 bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]">
                      {ACTION_TYPES.map(t => (
                        <option key={t.key} value={t.key}>{t.label}</option>
                      ))}
                    </select>

                    <button
                      onClick={() => onDeleteAction(action.id)}
                      className="p-1 rounded text-[#ef4444] hover:bg-[#ef4444]/10">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>

                  {/* 目标组件 (show/hide/toggle/animate) */}
                  {['show', 'hide', 'toggle', 'animate'].includes(action.type) && (
                    <select
                      value={action.targetId || ''}
                      onChange={e => {
                        const el = elements.find(el => el.id === e.target.value);
                        updateAction(action.id, {
                          targetId: e.target.value,
                          targetName: el?.name || '',
                        });
                      }}
                      className="w-full bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]">
                      <option value="">-- 选择目标组件 --</option>
                      {elements.map(el => (
                        <option key={el.id} value={el.id}>{el.name}</option>
                      ))}
                    </select>
                  )}

                  {/* 绑定脚本配置：平铺脚本列表多选 */}
                  {action.type === 'script' && (
                    <div className="space-y-1.5 rounded bg-[#f97316]/5 border border-[#f97316]/20 p-2">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1">
                          <Code2 className="w-3 h-3 text-[#f97316]" />
                          <span className="text-[10px] text-[#f97316]">选择脚本（可多选）</span>
                        </div>
                        <span className="text-[9px] text-[#4a6a96]">已选 {selectedScriptIds.length}</span>
                      </div>

                      {flatScripts.length === 0 ? (
                        <div className="px-2 py-2 rounded bg-[#03142d] border border-[#1a3a6e] text-[9px] text-[#4a6a96] text-center">
                          暂无脚本，请先在「脚本」tab 编写
                        </div>
                      ) : (
                        <div className="space-y-1 max-h-40 overflow-y-auto">
                          {flatScripts.map((s, i) => {
                            const checked = selectedScriptIds.includes(s.key);
                            return (
                              <label
                                key={s.key}
                                className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer border ${checked ? 'bg-[#f97316]/10 border-[#f97316]/40' : 'bg-[#03142d] border-[#1a3a6e] hover:border-[#f97316]/30'}`}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const next = checked
                                      ? selectedScriptIds.filter(k => k !== s.key)
                                      : [...selectedScriptIds, s.key];
                                    updateAction(action.id, { scriptIds: next });
                                  }}
                                  className="accent-[#f97316] w-3 h-3"
                                />
                                <span className="text-[10px] text-[#f97316]">脚本{i + 1}</span>
                                <span className="text-[10px] text-[#c8dcf8] truncate">{s.fn}()</span>
                                <span className="text-[9px] text-[#4a6a96] ml-auto truncate">{s.elName}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 延迟执行 */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-[#4a6a96] w-12 shrink-0">延迟</span>
                    <input
                      type="number"
                      placeholder="0"
                      value={action.delay || 0}
                      onChange={e => updateAction(action.id, { delay: parseInt(e.target.value) || 0 })}
                      className="flex-1 bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]"
                    />
                    <span className="text-[10px] text-[#4a6a96]">ms</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
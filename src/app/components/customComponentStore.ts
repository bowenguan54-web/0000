export type CustomPropType = 'string' | 'number' | 'boolean' | 'color' | 'select';

export interface CustomPropSchema {
  key: string;
  label: string;
  type: CustomPropType;
  default: any;
  min?: number;
  max?: number;
  options?: string[];
}

export interface CustomComponentMeta {
  id: string;
  name: string;
  version: string;
  desc: string;
  entry: string;
  props: CustomPropSchema[];
  defaultSize: { w: number; h: number };
  createdAt: number;
}

const STORAGE_KEY = 'goview_custom_components';
const listeners = new Set<() => void>();
let cache: CustomComponentMeta[] | null = null;

function load(): CustomComponentMeta[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = raw ? JSON.parse(raw) : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cache || [])); } catch {}
  listeners.forEach(fn => fn());
}

export function listCustomComponents(): CustomComponentMeta[] {
  return [...load()];
}

export function addCustomComponent(input: {
  name: string; version: string; desc: string; entry: string;
}): CustomComponentMeta {
  const meta: CustomComponentMeta = {
    id: `cc-${Date.now()}`,
    name: input.name,
    version: input.version || '1.0.0',
    desc: input.desc || '',
    entry: input.entry || 'index.js',
    defaultSize: { w: 400, h: 280 },
    props: defaultPropsForName(input.name),
    createdAt: Date.now(),
  };
  cache = [meta, ...load()];
  persist();
  return meta;
}

export function removeCustomComponent(id: string) {
  cache = load().filter(c => c.id !== id);
  persist();
}

export function subscribeCustomComponents(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

// Mock default props derived from name keywords (simulates manifest parsing)
function defaultPropsForName(name: string): CustomPropSchema[] {
  const base: CustomPropSchema[] = [
    { key: 'title', label: '标题', type: 'string', default: name },
    { key: 'value', label: '数值', type: 'number', default: 60, min: 0, max: 1000 },
    { key: 'unit', label: '单位', type: 'string', default: 'm³/h' },
    { key: 'primaryColor', label: '主色', type: 'color', default: '#1677ff' },
    { key: 'accentColor', label: '辅色', type: 'color', default: '#06b6d4' },
    { key: 'showLegend', label: '显示图例', type: 'boolean', default: true },
    { key: 'animate', label: '启用动画', type: 'boolean', default: true },
    { key: 'theme', label: '主题', type: 'select', default: 'dark', options: ['dark', 'light', 'tech'] },
    { key: 'refreshSec', label: '刷新间隔(秒)', type: 'number', default: 5, min: 1, max: 600 },
  ];
  return base;
}

// ── Shared types & utilities for EditorPage split files ────────

import type { CustomComponentMeta } from '../customComponentStore';

export interface ScriptItem {
  id: string;
  name: string;
  category: 'data' | 'custom';
  enabled: boolean;
  code: string;
}

export interface CanvasElement {
  id: string;
  name: string;
  type: 'chart' | 'text' | 'image' | 'video' | 'monitor' | 'border' | 'icon' | 'shape' | 'template' | 'modal' | 'tabs' | 'custom' | 'layout';
  x: number; y: number; w: number; h: number;
  locked: boolean;
  visible: boolean;
  bg: string;
  preview?: string;
  rotation?: number;
  groupId?: string;
  layerFolderId?: string;
  customMeta?: CustomComponentMeta;
  customProps?: Record<string, any>;
  layoutMeta?: { kind: string; name: string; color: string; hooks?: string[]; customId?: string };
  subtype?: string;
  styleProps?: Record<string, any>;
}

export type RightTab = 'custom' | 'animation' | 'data' | 'event' | 'script';

export function parseFunctionNames(code: string): string[] {
  if (!code) return [];
  const names: string[] = [];
  for (const m of code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)) names.push(m[1]);
  for (const m of code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/g)) names.push(m[1]);
  return [...new Set(names)];
}

export const SCRIPT_EVENT_TYPES = [
  { key: 'onClick',      label: '点击 (click)',         kind: 'mouse' as const },
  { key: 'onDblClick',   label: '双击 (dblclick)',      kind: 'mouse' as const },
  { key: 'onHover',      label: '移入 (mouseenter)',    kind: 'mouse' as const },
  { key: 'onLeave',      label: '移出 (mouseleave)',    kind: 'mouse' as const },
  { key: 'onKeyDown',    label: '按键按下 (keydown)',   kind: 'keyboard' as const },
  { key: 'onKeyUp',      label: '按键松开 (keyup)',     kind: 'keyboard' as const },
  { key: 'onHotkey',     label: '组合键 (hotkey)',      kind: 'keyboard' as const },
  { key: 'onDataUpdate', label: '数据更新',              kind: 'other' as const },
  { key: 'onLoad',       label: '加载完成',              kind: 'other' as const },
] as const;

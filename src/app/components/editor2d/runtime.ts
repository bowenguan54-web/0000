// Runtime evaluator for the 2D engine.

import type { Editor2DNode } from './types';

export interface DataContext {
  data: Record<string, any>;
  page?: Record<string, any>;
  global?: Record<string, any>;
}

export function evaluateExpression(
  expr: string | undefined,
  ctx: DataContext,
  node?: Editor2DNode,
): any {
  if (!expr) return undefined;
  const src = String(expr).trim();
  if (!src) return undefined;
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('data', 'page', 'global', 'node', `"use strict"; return (${src});`);
    return fn(ctx.data ?? {}, ctx.page ?? {}, ctx.global ?? {}, node);
  } catch {
    return undefined;
  }
}

export function isVisible(node: Editor2DNode, ctx: DataContext): boolean {
  if (!node.visible) return false;
  if (!node.condition) return true;
  const v = evaluateExpression(node.condition, ctx, node);
  return v === undefined ? true : Boolean(v);
}

export function resolveBinding(node: Editor2DNode, ctx: DataContext): any {
  const path = node.bindings?.dataPath;
  if (!path) return undefined;
  return evaluateExpression(path, ctx, node);
}

export function runEvent(
  node: Editor2DNode,
  event: 'onClick' | 'onDblClick' | 'onHover',
  ctx: DataContext,
): void {
  const code = node.events?.[event];
  if (!code) return;
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('data', 'page', 'global', 'node', `"use strict"; ${code}`);
    fn(ctx.data ?? {}, ctx.page ?? {}, ctx.global ?? {}, node);
  } catch (err) {
    console.warn('[2d-runtime] event error', event, err);
  }
}

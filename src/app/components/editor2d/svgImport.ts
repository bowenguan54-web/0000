// SVG/DXF import: parse uploaded files into Editor2DNode records.

import type { Editor2DNode } from './types';

let uid = 0;
const nextId = () => `e2d-svg-${Date.now()}-${++uid}`;

export interface ImportResult {
  nodes: Editor2DNode[];
  width: number;
  height: number;
}

export function importSvgString(svgText: string, originX = 0, originY = 0): ImportResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.nodeName !== 'svg') {
    return { nodes: [], width: 0, height: 0 };
  }

  const vb = (root.getAttribute('viewBox') || '').split(/\s+/).map(Number);
  const width  = Number(root.getAttribute('width'))  || vb[2] || 800;
  const height = Number(root.getAttribute('height')) || vb[3] || 600;

  const nodes: Editor2DNode[] = [{
    id: nextId(),
    name: 'SVG 导入',
    type: 'svgRaw',
    x: originX, y: originY,
    w: Math.round(width), h: Math.round(height),
    locked: false, visible: true,
    svgRaw: root.innerHTML,
    svgViewBox: root.getAttribute('viewBox') || `0 0 ${width} ${height}`,
  }];

  return { nodes, width, height };
}

export function importDxfStub(filename: string, originX = 0, originY = 0): ImportResult {
  return {
    nodes: [{
      id: nextId(),
      name: `DXF: ${filename}`,
      type: 'dxfPlaceholder',
      x: originX, y: originY, w: 320, h: 200,
      locked: false, visible: true,
    }],
    width: 320, height: 200,
  };
}

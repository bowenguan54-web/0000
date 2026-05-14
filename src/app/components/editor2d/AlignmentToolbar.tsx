import React from 'react';
import {
  AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal,
  AlignStartVertical,   AlignCenterVertical,   AlignEndVertical,
  AlignHorizontalDistributeCenter, AlignVerticalDistributeCenter,
} from 'lucide-react';
import type { Editor2DNode } from './types';

export type AlignKind =
  | 'left' | 'hcenter' | 'right'
  | 'top'  | 'vcenter' | 'bottom'
  | 'distH' | 'distV';

interface Props {
  selected: Editor2DNode[];
  zoom: number;
  onApply: (kind: AlignKind) => void;
}

// Floating toolbar above the bounding box of multi-selected nodes.
// Positioned in canvas coordinates (consumed inside SvgCanvas's outer wrapper),
// so we receive zoom and convert to screen pixels.
export function AlignmentToolbar({ selected, zoom, onApply }: Props) {
  if (selected.length < 2) return null;
  const minX = Math.min(...selected.map(e => e.x));
  const minY = Math.min(...selected.map(e => e.y));
  const maxX = Math.max(...selected.map(e => e.x + e.w));
  const scale = zoom / 100;
  const left = (minX) * scale;
  const top  = (minY - 36 / scale) * scale;
  const width = (maxX - minX) * scale;

  const items: { k: AlignKind; label: string; Icon: any }[] = [
    { k:'left',    label:'左对齐',     Icon: AlignStartVertical },
    { k:'hcenter', label:'水平居中',   Icon: AlignCenterVertical },
    { k:'right',   label:'右对齐',     Icon: AlignEndVertical },
    { k:'top',     label:'顶对齐',     Icon: AlignStartHorizontal },
    { k:'vcenter', label:'垂直居中',   Icon: AlignCenterHorizontal },
    { k:'bottom',  label:'底对齐',     Icon: AlignEndHorizontal },
    { k:'distH',   label:'水平等距',   Icon: AlignHorizontalDistributeCenter },
    { k:'distV',   label:'垂直等距',   Icon: AlignVerticalDistributeCenter },
  ];

  return (
    <div
      className="absolute z-[300] flex items-center gap-0.5 px-1.5 py-1 rounded bg-[#0e1d38] border border-[#1a3a6e] shadow-lg pointer-events-auto"
      style={{ left, top, minWidth: width }}
      onMouseDown={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
    >
      {items.map(it => (
        <button key={it.k}
          title={it.label}
          onClick={() => onApply(it.k)}
          className="w-6 h-6 flex items-center justify-center rounded text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/15">
          <it.Icon className="w-3.5 h-3.5"/>
        </button>
      ))}
    </div>
  );
}

export function applyAlignment(nodes: Editor2DNode[], kind: AlignKind): Editor2DNode[] {
  if (nodes.length < 2) return nodes;
  const ids = new Set(nodes.map(n => n.id));
  const xs  = nodes.map(n => n.x);
  const ys  = nodes.map(n => n.y);
  const rs  = nodes.map(n => n.x + n.w);
  const bs  = nodes.map(n => n.y + n.h);
  const minX = Math.min(...xs), maxX = Math.max(...rs);
  const minY = Math.min(...ys), maxY = Math.max(...bs);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const map = new Map<string, { x: number; y: number }>();
  if (kind === 'distH' || kind === 'distV') {
    const sorted = [...nodes].sort((a, b) => kind === 'distH' ? a.x - b.x : a.y - b.y);
    const total = kind === 'distH' ? maxX - minX : maxY - minY;
    const occupy = sorted.reduce((s, n) => s + (kind === 'distH' ? n.w : n.h), 0);
    const gap = (total - occupy) / Math.max(1, sorted.length - 1);
    let cursor = kind === 'distH' ? minX : minY;
    sorted.forEach(n => {
      if (kind === 'distH') { map.set(n.id, { x: Math.round(cursor), y: n.y }); cursor += n.w + gap; }
      else                  { map.set(n.id, { x: n.x, y: Math.round(cursor) }); cursor += n.h + gap; }
    });
  } else {
    nodes.forEach(n => {
      let nx = n.x, ny = n.y;
      switch (kind) {
        case 'left':    nx = minX; break;
        case 'right':   nx = maxX - n.w; break;
        case 'hcenter': nx = Math.round(cx - n.w / 2); break;
        case 'top':     ny = minY; break;
        case 'bottom':  ny = maxY - n.h; break;
        case 'vcenter': ny = Math.round(cy - n.h / 2); break;
      }
      map.set(n.id, { x: nx, y: ny });
    });
  }

  return nodes.map(n => ids.has(n.id) ? { ...n, ...map.get(n.id)! } : n);
}

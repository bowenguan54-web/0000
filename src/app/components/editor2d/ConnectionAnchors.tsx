import React, { useState } from 'react';
import type { Editor2DNode } from './types';

export interface AnchorPoint { x: number; y: number; key: string; }

export function getAnchors(el: Editor2DNode): AnchorPoint[] {
  return [
    { key: 'n',  x: el.x + el.w / 2, y: el.y },
    { key: 'ne', x: el.x + el.w,     y: el.y },
    { key: 'e',  x: el.x + el.w,     y: el.y + el.h / 2 },
    { key: 'se', x: el.x + el.w,     y: el.y + el.h },
    { key: 's',  x: el.x + el.w / 2, y: el.y + el.h },
    { key: 'sw', x: el.x,            y: el.y + el.h },
    { key: 'w',  x: el.x,            y: el.y + el.h / 2 },
    { key: 'nw', x: el.x,            y: el.y },
  ];
}

interface Props {
  elements: Editor2DNode[];
  hoveredId: string | null;
  scale: number;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onConnect: (from: { id: string; key: string }, to: { id: string; key: string } | { x: number; y: number }) => void;
}

// Renders 8-direction anchor dots on the hovered node and lets the user drag
// from one anchor to another node's nearest anchor — committing a connector
// node (path) on release. Live preview is a Bezier curve.
export function ConnectionAnchors({ elements, hoveredId, scale, canvasRef, onConnect }: Props) {
  const [drag, setDrag] = useState<null | {
    fromId: string; fromKey: string;
    sx: number; sy: number; ex: number; ey: number;
  }>(null);

  const target = elements.find(e => e.id === hoveredId) ?? null;
  const r = 5 / scale;

  const onAnchorDown = (e: React.MouseEvent, el: Editor2DNode, a: AnchorPoint) => {
    e.stopPropagation();
    e.preventDefault();
    setDrag({ fromId: el.id, fromKey: a.key, sx: a.x, sy: a.y, ex: a.x, ey: a.y });

    const rect = canvasRef.current!.getBoundingClientRect();
    const onMove = (ev: MouseEvent) => {
      const x = (ev.clientX - rect.left) / scale;
      const y = (ev.clientY - rect.top)  / scale;
      setDrag(d => d ? { ...d, ex: x, ey: y } : d);
    };
    const onUp = (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const x = (ev.clientX - rect.left) / scale;
      const y = (ev.clientY - rect.top)  / scale;
      const hit = elements.find(n => n.id !== el.id && x >= n.x && x <= n.x + n.w && y >= n.y && y <= n.y + n.h);
      if (hit) {
        const anchors = getAnchors(hit);
        const nearest = anchors.reduce((best, p) =>
          Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y) ? p : best, anchors[0]);
        onConnect({ id: el.id, key: a.key }, { id: hit.id, key: nearest.key });
      } else {
        onConnect({ id: el.id, key: a.key }, { x, y });
      }
      setDrag(null);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <g pointerEvents="all">
      {target && getAnchors(target).map(a => (
        <circle key={a.key} cx={a.x} cy={a.y} r={r}
          fill="#22d3ee" stroke="#fff" strokeWidth={1 / scale}
          style={{ cursor: 'crosshair' }}
          onMouseDown={e => onAnchorDown(e, target, a)}
        />
      ))}
      {drag && (() => {
        const dx = drag.ex - drag.sx;
        const dy = drag.ey - drag.sy;
        const c1x = drag.sx + dx * 0.5;
        const c1y = drag.sy;
        const c2x = drag.ex - dx * 0.5;
        const c2y = drag.ey;
        return (
          <path
            d={`M${drag.sx},${drag.sy} C${c1x},${c1y} ${c2x},${c2y} ${drag.ex},${drag.ey}`}
            fill="none" stroke="#22d3ee" strokeWidth={2 / scale}
            strokeDasharray={`${4 / scale} ${4 / scale}`}
            pointerEvents="none"
          />
        );
      })()}
    </g>
  );
}

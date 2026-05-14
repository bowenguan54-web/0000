import React from 'react';
import type { Editor2DNode } from './types';

interface Props {
  el: Editor2DNode;
  scale: number;
  onResizeMouseDown: (e: React.MouseEvent, el: Editor2DNode, h: string) => void;
  onRotateMouseDown: (e: React.MouseEvent, el: Editor2DNode) => void;
}

// Selection handles drawn in canvas (SVG) coordinates. Sizes are divided by
// `scale` so they remain visually constant regardless of zoom level.
export function SelectionLayer({ el, scale, onResizeMouseDown, onRotateMouseDown }: Props) {
  const s = 10 / scale;
  const sw = 2 / scale;
  const half = s / 2;

  const handles: { key: string; x: number; y: number; cursor: string }[] = [
    { key: 'nw', x: el.x,             y: el.y,            cursor: 'nw-resize' },
    { key: 'n',  x: el.x + el.w / 2,  y: el.y,            cursor: 'n-resize'  },
    { key: 'ne', x: el.x + el.w,      y: el.y,            cursor: 'ne-resize' },
    { key: 'e',  x: el.x + el.w,      y: el.y + el.h / 2, cursor: 'e-resize'  },
    { key: 'se', x: el.x + el.w,      y: el.y + el.h,     cursor: 'se-resize' },
    { key: 's',  x: el.x + el.w / 2,  y: el.y + el.h,     cursor: 's-resize'  },
    { key: 'sw', x: el.x,             y: el.y + el.h,     cursor: 'sw-resize' },
    { key: 'w',  x: el.x,             y: el.y + el.h / 2, cursor: 'w-resize'  },
  ];

  const rotR  = 12 / scale;
  const rotCx = el.x + el.w / 2;
  const rotCy = el.y - 34 / scale;

  return (
    <g>
      {handles.map(h => (
        <rect
          key={h.key}
          x={h.x - half} y={h.y - half} width={s} height={s}
          fill="#fff" stroke="#1677ff" strokeWidth={sw}
          style={{ cursor: h.cursor }}
          onMouseDown={e => onResizeMouseDown(e, el, h.key)}
        />
      ))}
      <line
        x1={rotCx} y1={el.y}
        x2={rotCx} y2={rotCy + rotR}
        stroke="#1677ff" strokeWidth={1 / scale}
        pointerEvents="none"
      />
      <circle
        cx={rotCx} cy={rotCy} r={rotR}
        fill="#1677ff"
        style={{ cursor: 'grab' }}
        onMouseDown={e => onRotateMouseDown(e, el)}
      />
    </g>
  );
}

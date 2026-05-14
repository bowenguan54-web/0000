import React, { useEffect, useRef, useState } from 'react';
import type { Editor2DNode } from './types';

export type DrawTool = 'select' | 'pen' | 'polyline' | 'rect' | 'ellipse';

interface Props {
  tool: DrawTool;
  width: number;
  height: number;
  scale: number;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onCommit: (node: Editor2DNode) => void;
  onCancel: () => void;
}

// Captures pointer input while a non-select tool is active and emits a new
// Editor2DNode on commit.
export function DrawingLayer({ tool, width, height, scale, canvasRef, onCommit, onCancel }: Props) {
  const [points, setPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [hover, setHover]   = useState<{ x: number; y: number } | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    setPoints([]);
    setHover(null);
    startRef.current = null;
    draggingRef.current = false;
  }, [tool]);

  if (tool === 'select') return null;

  const toCanvas = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top)  / scale,
    };
  };

  const commitPath = (pts: Array<{ x: number; y: number }>, closed: boolean) => {
    if (pts.length < 2) return;
    const xs = pts.map(p => p.x);
    const ys = pts.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const w = Math.max(2, maxX - minX);
    const h = Math.max(2, maxY - minY);
    const rel = pts.map(p => ({ x: p.x - minX, y: p.y - minY }));
    const d = rel.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      + (closed ? ' Z' : '');
    onCommit({
      id: `e2d-path-${Date.now()}`,
      name: tool === 'pen' ? '画笔' : '折线',
      type: 'path',
      x: Math.round(minX), y: Math.round(minY),
      w: Math.round(w),    h: Math.round(h),
      locked: false, visible: true,
      pathD: d,
      stroke: '#4a9eff',
      strokeWidth: 2,
      fill: 'none',
    });
  };

  const commitRect = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    const w = Math.max(4, Math.abs(b.x - a.x));
    const h = Math.max(4, Math.abs(b.y - a.y));
    onCommit({
      id: `e2d-shape-${Date.now()}`,
      name: tool === 'rect' ? '矩形' : '椭圆',
      type: tool === 'rect' ? 'shapeRect' : 'shapeEllipse',
      x: Math.round(x), y: Math.round(y),
      w: Math.round(w), h: Math.round(h),
      locked: false, visible: true,
      stroke: '#4a9eff',
      strokeWidth: 2,
      fill: 'rgba(22,119,255,0.15)',
    });
  };

  const onDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const p = toCanvas(e);
    if (tool === 'pen') {
      draggingRef.current = true;
      setPoints([p]);
    } else if (tool === 'polyline') {
      setPoints(prev => [...prev, p]);
    } else {
      startRef.current = p;
      draggingRef.current = true;
      setHover(p);
    }
  };

  const onMove = (e: React.MouseEvent) => {
    const p = toCanvas(e);
    if (tool === 'pen' && draggingRef.current) {
      setPoints(prev => [...prev, p]);
    } else if (tool === 'polyline' || tool === 'rect' || tool === 'ellipse') {
      setHover(p);
    }
  };

  const onUp = (e: React.MouseEvent) => {
    if (tool === 'pen' && draggingRef.current) {
      draggingRef.current = false;
      const pts = [...points, toCanvas(e)];
      setPoints([]);
      commitPath(pts, false);
      onCancel();
    } else if ((tool === 'rect' || tool === 'ellipse') && draggingRef.current && startRef.current) {
      draggingRef.current = false;
      commitRect(startRef.current, toCanvas(e));
      startRef.current = null;
      setHover(null);
      onCancel();
    }
  };

  const onDouble = () => {
    if (tool === 'polyline' && points.length >= 2) {
      commitPath(points, false);
      setPoints([]);
      setHover(null);
      onCancel();
    }
  };

  const onContext = (e: React.MouseEvent) => {
    if (tool === 'polyline') {
      e.preventDefault();
      onCancel();
      setPoints([]);
      setHover(null);
    }
  };

  let previewPath = '';
  if (tool === 'pen' && points.length > 0) {
    previewPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  } else if (tool === 'polyline' && points.length > 0) {
    const pts = hover ? [...points, hover] : points;
    previewPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  }

  return (
    <g
      onMouseDown={onDown}
      onMouseMove={onMove}
      onMouseUp={onUp}
      onDoubleClick={onDouble}
      onContextMenu={onContext}
      style={{ cursor: 'crosshair' }}
    >
      <rect x={0} y={0} width={width} height={height} fill="transparent" />

      {previewPath && (
        <path d={previewPath} fill="none" stroke="#4a9eff" strokeWidth={2 / scale} />
      )}
      {tool === 'polyline' && points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3 / scale} fill="#1677ff" />
      ))}
      {(tool === 'rect' || tool === 'ellipse') && startRef.current && hover && (() => {
        const a = startRef.current, b = hover;
        const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
        const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
        return tool === 'rect' ? (
          <rect x={x} y={y} width={w} height={h}
            fill="rgba(22,119,255,0.15)" stroke="#4a9eff" strokeWidth={2 / scale} />
        ) : (
          <ellipse cx={x + w / 2} cy={y + h / 2} rx={w / 2} ry={h / 2}
            fill="rgba(22,119,255,0.15)" stroke="#4a9eff" strokeWidth={2 / scale} />
        );
      })()}
    </g>
  );
}

import React from 'react';
import { Shapes } from 'lucide-react';
import type { Editor2DNode, Marquee } from './types';
import { SvgNode } from './SvgNode';
import { DrawingLayer, type DrawTool } from './DrawingLayer';
import { isVisible, runEvent, type DataContext } from './runtime';
import { ConnectionAnchors, getAnchors } from './ConnectionAnchors';

export interface SvgCanvasProps {
  width: number;
  height: number;
  background: string;
  backgroundImage: string | null;
  zoom: number;
  elements: Editor2DNode[];
  selectedId: string | null;
  selectedIds: Set<string>;
  marquee: Marquee | null;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  renderWidget: (el: Editor2DNode) => React.ReactNode;
  onCanvasInnerMouseDown: (e: React.MouseEvent) => void;
  onCanvasDrop: (e: React.DragEvent) => void;
  onElementMouseDown: (e: React.MouseEvent, el: Editor2DNode) => void;
  onElementContextMenu: (e: React.MouseEvent, el: Editor2DNode) => void;
  onResizeHandleMouseDown: (e: React.MouseEvent, el: Editor2DNode, h: string) => void;
  onRotateHandleMouseDown: (e: React.MouseEvent, el: Editor2DNode) => void;
  drawTool?: DrawTool;
  onDrawCommit?: (n: Editor2DNode) => void;
  onDrawCancel?: () => void;
  runtimeData?: DataContext;
  onConnect?: (from: { id: string; key: string }, to: { id: string; key: string } | { x: number; y: number }) => void;
}

// Root SVG canvas for the 2D editor.
//
// This component is the foundation for the upcoming engine features
// (vector drawing, SVG/DXF import, data binding, conditional logic, GIS
// layers, etc.). It owns no state — all interaction handlers are passed
// in by Editor2DPage so the existing drag/resize/rotate/marquee logic
// continues to work unchanged.
//
// Coordinate system: the SVG uses a viewBox of `0 0 width height` so node
// coordinates remain in canvas pixels. The outer wrapper div is sized to
// `width*scale × height*scale` so getBoundingClientRect() math used by the
// parent (offset / scale) is equivalent to the previous DOM layout.
export function SvgCanvas(props: SvgCanvasProps) {
  const {
    width: W, height: H, background, backgroundImage, zoom,
    elements, selectedId, selectedIds, marquee, canvasRef, renderWidget,
    onCanvasInnerMouseDown, onCanvasDrop,
    onElementMouseDown, onElementContextMenu,
    onResizeHandleMouseDown, onRotateHandleMouseDown,
    drawTool = 'select', onDrawCommit, onDrawCancel, runtimeData,
    onConnect,
  } = props;

  const scale = zoom / 100;
  const ctx: DataContext = runtimeData ?? { data: {} };
  const visible = (el: Editor2DNode) =>
    runtimeData ? isVisible(el, ctx) : el.visible;
  const drawingActive = drawTool !== 'select';

  return (
    <div
      ref={canvasRef}
      className="relative shadow-2xl"
      onDrop={onCanvasDrop}
      onDragOver={e => e.preventDefault()}
      onClick={e => e.stopPropagation()}
      style={{ width: W * scale, height: H * scale }}
    >
      <svg
        width={W * scale}
        height={H * scale}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute top-0 left-0 select-none"
        onMouseDown={onCanvasInnerMouseDown}
      >
        {backgroundImage ? (
          <image
            href={backgroundImage}
            x={0} y={0} width={W} height={H}
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <rect x={0} y={0} width={W} height={H} fill={background} />
        )}

        <line
          x1={W / 2} y1={0} x2={W / 2} y2={H}
          stroke="#1677ff" strokeOpacity={0.3} strokeWidth={1 / scale}
          pointerEvents="none"
        />

        {elements.filter(visible).map(el => {
          const isSel   = el.id === selectedId;
          const isMulti = selectedIds.has(el.id) && !isSel;
          const onDown = (e: React.MouseEvent, n: Editor2DNode) => {
            if (runtimeData) runEvent(n, 'onClick', ctx);
            onElementMouseDown(e, n);
          };
          return (
            <SvgNode
              key={el.id}
              el={el}
              scale={scale}
              isSelected={isSel}
              isMultiSelected={isMulti}
              renderWidget={renderWidget}
              onMouseDown={onDown}
              onContextMenu={onElementContextMenu}
              onResizeHandleMouseDown={onResizeHandleMouseDown}
              onRotateHandleMouseDown={onRotateHandleMouseDown}
            />
          );
        })}

        {drawingActive && onDrawCommit && (
          <DrawingLayer
            tool={drawTool}
            width={W} height={H} scale={scale}
            canvasRef={canvasRef}
            onCommit={onDrawCommit}
            onCancel={onDrawCancel ?? (() => undefined)}
          />
        )}

        {/* 8-direction connection anchors — shown on the selected node only */}
        {!drawingActive && onConnect && selectedId && (() => {
          const host = elements.find(e => e.id === selectedId && visible(e));
          return host ? (
            <ConnectionAnchors
              elements={elements}
              hoveredId={host.id}
              scale={scale}
              canvasRef={canvasRef}
              onConnect={(from, to) => onConnect(from, to)}
            />
          ) : null;
        })()}

        {marquee && (() => {
          const x = Math.min(marquee.sx, marquee.ex);
          const y = Math.min(marquee.sy, marquee.ey);
          const w = Math.abs(marquee.ex - marquee.sx);
          const h = Math.abs(marquee.ey - marquee.sy);
          return w > 2 || h > 2 ? (
            <rect
              x={x} y={y} width={w} height={h}
              fill="rgba(22,119,255,0.08)"
              stroke="#1677ff"
              strokeWidth={1.5 / scale}
              pointerEvents="none"
            />
          ) : null;
        })()}
      </svg>

      {elements.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none">
          <Shapes className="w-12 h-12 text-[#1a3a6e]" />
          <div className="text-[#2a4a7e] text-sm">从左侧「图元」或「组件」面板拖拽元素至画布</div>
        </div>
      )}
    </div>
  );
}

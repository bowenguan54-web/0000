import React from 'react';
import type { Editor2DNode } from './types';
import { SelectionLayer } from './SelectionLayer';

interface Props {
  el: Editor2DNode;
  scale: number;
  isSelected: boolean;
  isMultiSelected: boolean;
  renderWidget: (el: Editor2DNode) => React.ReactNode;
  onMouseDown: (e: React.MouseEvent, el: Editor2DNode) => void;
  onContextMenu: (e: React.MouseEvent, el: Editor2DNode) => void;
  onResizeHandleMouseDown: (e: React.MouseEvent, el: Editor2DNode, h: string) => void;
  onRotateHandleMouseDown: (e: React.MouseEvent, el: Editor2DNode) => void;
}

// Renders one node as an SVG <g>: background rect (if any), HTML widget via
// <foreignObject>, outline, and selection handles. Rotation is applied around
// the element's center so it matches the previous CSS rotate behaviour.
export function SvgNode(props: Props) {
  const {
    el, scale, isSelected, isMultiSelected, renderWidget,
    onMouseDown, onContextMenu, onResizeHandleMouseDown, onRotateHandleMouseDown,
  } = props;

  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  const transform = el.rotation ? `rotate(${el.rotation} ${cx} ${cy})` : undefined;

  const outlineStroke = isSelected
    ? '#1677ff'
    : isMultiSelected
      ? '#06b6d4'
      : 'rgba(74,158,255,0.15)';
  const outlineWidth = (isSelected || isMultiSelected ? 2 : 1) / scale;
  const outlineDash  = isSelected || isMultiSelected ? undefined : `${4 / scale} ${4 / scale}`;

  return (
    <g
      transform={transform}
      style={{ cursor: el.locked ? 'not-allowed' : 'move' }}
      onMouseDown={e => onMouseDown(e, el)}
      onContextMenu={e => onContextMenu(e, el)}
      onClick={e => e.stopPropagation()}
    >
      {el.bg && (
        <rect x={el.x} y={el.y} width={el.w} height={el.h} fill={el.bg} />
      )}
      <foreignObject x={el.x} y={el.y} width={el.w} height={el.h}>
        <div
          // @ts-expect-error xmlns attribute is required for foreignObject HTML content.
          xmlns="http://www.w3.org/1999/xhtml"
          style={{ width: '100%', height: '100%' }}
        >
          {renderWidget(el)}
        </div>
      </foreignObject>
      <rect
        x={el.x} y={el.y} width={el.w} height={el.h}
        fill="none"
        stroke={outlineStroke}
        strokeWidth={outlineWidth}
        strokeDasharray={outlineDash}
        pointerEvents="none"
      />
      {isSelected && !el.locked && (
        <SelectionLayer
          el={el}
          scale={scale}
          onResizeMouseDown={onResizeHandleMouseDown}
          onRotateMouseDown={onRotateHandleMouseDown}
        />
      )}
    </g>
  );
}

// Shared types for the 2D SVG canvas engine.
// Editor2DPage's CanvasElement is structurally compatible with Editor2DNode.

export interface NodeBindings {
  dataPath?: string;
  source?: 'static' | 'mqtt' | 'opcua' | 'http';
  [key: string]: any;
}

export interface NodeEvents {
  onClick?: string;
  onDblClick?: string;
  onHover?: string;
  scriptId?: string;
  [key: string]: any;
}

export interface NodeAnimation {
  name?: string;
  duration?: number;
  loop?: boolean;
  [key: string]: any;
}

export interface Editor2DNode {
  id: string;
  name: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  locked: boolean;
  visible: boolean;
  bg?: string;
  rotation?: number;
  groupId?: string;
  symbolCat?: string;
  symbolIdx?: number;
  symbolColor?: string;
  preview?: string;
  // Reserved extension points for steps 2 & 3 of the engine roadmap.
  bindings?: NodeBindings;
  events?: NodeEvents;
  script?: string;
  condition?: string;
  animation?: NodeAnimation;
  [key: string]: any;
}

export interface Marquee {
  sx: number;
  sy: number;
  ex: number;
  ey: number;
}

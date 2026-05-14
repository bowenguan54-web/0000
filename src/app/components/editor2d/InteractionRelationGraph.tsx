import { useEffect, useRef, useState } from 'react';
import { X, ZoomIn, ZoomOut, Maximize2, GitBranch } from 'lucide-react';
import type { InteractionRelation } from './InteractionRelationPanel';

interface InteractionRelationGraphProps {
  relations: InteractionRelation[];
  elements: Array<{ id: string; name: string; type: string }>;
  onClose: () => void;
}

interface GraphNode {
  id: string;
  name: string;
  type: string;
  x: number;
  y: number;
  connections: number; // 连接数量
}

interface GraphEdge {
  from: string;
  to: string;
  relationId: string;
  relationName: string;
  trigger: string;
  action: string;
  enabled: boolean;
}

export function InteractionRelationGraph({
  relations,
  elements,
  onClose,
}: InteractionRelationGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  // 构建图数据
  const { nodes, edges } = buildGraph(elements, relations);

  // 布局算法 - 力导向布局
  useEffect(() => {
    layoutNodes(nodes);
  }, [elements, relations]);

  // 绘制图
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();

    // 应用缩放和平移
    ctx.translate(offset.x, offset.y);
    ctx.scale(zoom, zoom);

    // 绘制边
    edges.forEach(edge => {
      const fromNode = nodes.find(n => n.id === edge.from);
      const toNode = nodes.find(n => n.id === edge.to);
      if (!fromNode || !toNode) return;

      drawEdge(ctx, fromNode, toNode, edge);
    });

    // 绘制节点
    nodes.forEach(node => {
      drawNode(ctx, node, selectedNode === node.id);
    });

    ctx.restore();
  }, [nodes, edges, zoom, offset, selectedNode]);

  // 鼠标事件处理
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - offset.x) / zoom;
    const y = (e.clientY - rect.top - offset.y) / zoom;

    // 检查是否点击了节点
    const clickedNode = nodes.find(n =>
      Math.sqrt((n.x - x) ** 2 + (n.y - y) ** 2) < 40
    );

    if (clickedNode) {
      setSelectedNode(clickedNode.id);
    } else {
      setSelectedNode(null);
      setDragging(true);
      setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging) return;

    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(prev => Math.max(0.1, Math.min(3, prev * delta)));
  };

  const resetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setSelectedNode(null);
  };

  const selectedNodeInfo = nodes.find(n => n.id === selectedNode);
  const selectedRelations = selectedNode
    ? edges.filter(e => e.from === selectedNode || e.to === selectedNode)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="w-[90vw] h-[85vh] bg-[#0e1d38] rounded-lg border border-[#1a3a6e] flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a3a6e]">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-[#4a9eff]" />
            <span className="text-sm text-[#c8dcf8]">交互关系图</span>
            <span className="text-xs text-[#4a6a96]">
              {nodes.length} 个组件 · {edges.length} 个关系
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setZoom(prev => Math.min(3, prev * 1.2))}
              className="p-2 rounded text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all">
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(prev => Math.max(0.1, prev / 1.2))}
              className="p-2 rounded text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all">
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={resetView}
              className="p-2 rounded text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all">
              <Maximize2 className="w-4 h-4" />
            </button>
            <span className="text-xs text-[#4a6a96] w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <div className="w-px h-4 bg-[#1a3a6e]" />
            <button
              onClick={onClose}
              className="p-2 rounded text-[#8ba8c8] hover:text-[#ef4444] hover:bg-[#ef4444]/10 transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 主体区域 */}
        <div className="flex-1 flex overflow-hidden">
          {/* 画布 */}
          <div className="flex-1 relative bg-[#03142d]">
            <canvas
              ref={canvasRef}
              width={1600}
              height={900}
              className="w-full h-full cursor-move"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onWheel={handleWheel}
            />

            {/* 提示 */}
            <div className="absolute bottom-4 left-4 px-3 py-2 rounded bg-[#0e1d38]/90 border border-[#1a3a6e] text-[10px] text-[#4a6a96]">
              <div>拖拽画布移动 · 滚轮缩放 · 点击节点查看详情</div>
            </div>
          </div>

          {/* 侧边信息面板 */}
          {selectedNodeInfo && (
            <div className="w-72 border-l border-[#1a3a6e] bg-[#0e1d38] overflow-y-auto">
              <div className="p-4 space-y-4">
                {/* 节点信息 */}
                <div>
                  <div className="text-xs text-[#4a6a96] mb-2">选中组件</div>
                  <div className="px-3 py-2 rounded border border-[#1a3a6e] bg-[#03142d]">
                    <div className="text-sm text-[#c8dcf8] mb-1">{selectedNodeInfo.name}</div>
                    <div className="text-[10px] text-[#4a6a96]">
                      类型: {selectedNodeInfo.type} · 连接: {selectedNodeInfo.connections}
                    </div>
                  </div>
                </div>

                {/* 相关关系 */}
                <div>
                  <div className="text-xs text-[#4a6a96] mb-2">
                    相关关系 ({selectedRelations.length})
                  </div>
                  <div className="space-y-2">
                    {selectedRelations.length === 0 ? (
                      <div className="text-[10px] text-[#4a6a96] text-center py-4">
                        暂无关系
                      </div>
                    ) : (
                      selectedRelations.map((edge, idx) => {
                        const fromNode = nodes.find(n => n.id === edge.from);
                        const toNode = nodes.find(n => n.id === edge.to);
                        const isSource = edge.from === selectedNode;

                        return (
                          <div
                            key={idx}
                            className={`px-2 py-2 rounded border text-[10px] ${
                              edge.enabled
                                ? 'border-[#1a3a6e] bg-[#03142d]'
                                : 'border-[#1a3a6e]/50 bg-[#03142d]/50 opacity-60'
                            }`}>
                            <div className="text-[#c8dcf8] mb-1">{edge.relationName}</div>
                            <div className="text-[#4a6a96] space-y-0.5">
                              <div>
                                {isSource ? '触发' : '来自'}: {fromNode?.name}
                              </div>
                              <div>触发: {edge.trigger}</div>
                              <div>动作: {edge.action}</div>
                              <div>
                                {isSource ? '目标' : '执行'}: {toNode?.name}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 构建图数据
function buildGraph(
  elements: Array<{ id: string; name: string; type: string }>,
  relations: InteractionRelation[]
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeConnectionCount = new Map<string, number>();

  // 构建边
  relations.forEach(relation => {
    relation.actions.forEach(action => {
      if (!action.targetId) return;

      edges.push({
        from: relation.sourceId,
        to: action.targetId,
        relationId: relation.id,
        relationName: relation.name,
        trigger: getTriggerLabel(relation.trigger.type),
        action: getActionLabel(action.type),
        enabled: relation.enabled,
      });

      nodeConnectionCount.set(
        relation.sourceId,
        (nodeConnectionCount.get(relation.sourceId) || 0) + 1
      );
      nodeConnectionCount.set(
        action.targetId,
        (nodeConnectionCount.get(action.targetId) || 0) + 1
      );
    });
  });

  // 构建节点
  elements.forEach(el => {
    nodes.push({
      id: el.id,
      name: el.name,
      type: el.type,
      x: 0,
      y: 0,
      connections: nodeConnectionCount.get(el.id) || 0,
    });
  });

  return { nodes, edges };
}

// 力导向布局
function layoutNodes(nodes: GraphNode[]) {
  const centerX = 800;
  const centerY = 450;
  const radius = 300;

  if (nodes.length === 0) return;

  if (nodes.length === 1) {
    nodes[0].x = centerX;
    nodes[0].y = centerY;
    return;
  }

  // 圆形布局
  nodes.forEach((node, i) => {
    const angle = (i / nodes.length) * Math.PI * 2;
    node.x = centerX + Math.cos(angle) * radius;
    node.y = centerY + Math.sin(angle) * radius;
  });
}

// 绘制节点
function drawNode(
  ctx: CanvasRenderingContext2D,
  node: GraphNode,
  selected: boolean
) {
  const radius = 40;

  // 外圈光晕 (选中时)
  if (selected) {
    const gradient = ctx.createRadialGradient(node.x, node.y, radius, node.x, node.y, radius + 10);
    gradient.addColorStop(0, 'rgba(26, 119, 255, 0.3)');
    gradient.addColorStop(1, 'rgba(26, 119, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(node.x, node.y, radius + 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // 节点圆圈
  ctx.fillStyle = selected ? '#1a3a6e' : '#0e1d38';
  ctx.strokeStyle = selected ? '#1677ff' : '#1a3a6e';
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 节点名称
  ctx.fillStyle = '#c8dcf8';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxWidth = radius * 1.6;
  const text = node.name.length > 8 ? node.name.slice(0, 7) + '...' : node.name;
  ctx.fillText(text, node.x, node.y - 5, maxWidth);

  // 节点类型
  ctx.fillStyle = '#4a6a96';
  ctx.font = '10px sans-serif';
  ctx.fillText(node.type, node.x, node.y + 10, maxWidth);

  // 连接数徽章
  if (node.connections > 0) {
    const badgeX = node.x + radius - 10;
    const badgeY = node.y - radius + 10;
    const badgeRadius = 10;

    ctx.fillStyle = '#1677ff';
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, badgeRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(node.connections), badgeX, badgeY);
  }
}

// 绘制边
function drawEdge(
  ctx: CanvasRenderingContext2D,
  from: GraphNode,
  to: GraphNode,
  edge: GraphEdge
) {
  const nodeRadius = 40;

  // 计算起点和终点 (在圆圈边缘)
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const startX = from.x + Math.cos(angle) * nodeRadius;
  const startY = from.y + Math.sin(angle) * nodeRadius;
  const endX = to.x - Math.cos(angle) * nodeRadius;
  const endY = to.y - Math.sin(angle) * nodeRadius;

  // 绘制曲线
  ctx.strokeStyle = edge.enabled ? '#4a9eff' : '#4a6a96';
  ctx.lineWidth = edge.enabled ? 2 : 1;
  ctx.globalAlpha = edge.enabled ? 0.8 : 0.3;

  if (edge.enabled) {
    ctx.setLineDash([]);
  } else {
    ctx.setLineDash([4, 4]);
  }

  // 贝塞尔曲线
  const controlX = (startX + endX) / 2 + (to.y - from.y) * 0.2;
  const controlY = (startY + endY) / 2 - (to.x - from.x) * 0.2;

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(controlX, controlY, endX, endY);
  ctx.stroke();

  // 箭头
  const arrowSize = 8;
  const arrowAngle = Math.atan2(endY - controlY, endX - controlX);

  ctx.fillStyle = edge.enabled ? '#4a9eff' : '#4a6a96';
  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - arrowSize * Math.cos(arrowAngle - Math.PI / 6),
    endY - arrowSize * Math.sin(arrowAngle - Math.PI / 6)
  );
  ctx.lineTo(
    endX - arrowSize * Math.cos(arrowAngle + Math.PI / 6),
    endY - arrowSize * Math.sin(arrowAngle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
}

// 辅助函数
function getTriggerLabel(type: string): string {
  const map: Record<string, string> = {
    click: '点击',
    dblclick: '双击',
    hover: '悬停',
    dataChange: '数据变化',
    condition: '条件',
    timer: '定时器',
  };
  return map[type] || type;
}

function getActionLabel(type: string): string {
  const map: Record<string, string> = {
    show: '显示',
    hide: '隐藏',
    toggle: '切换',
    setData: '设置数据',
    animate: '动画',
    script: '脚本',
    navigate: '跳转',
  };
  return map[type] || type;
}

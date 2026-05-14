import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Home, Undo2, Redo2, Save, Eye, Globe, Search, Lock, Unlock,
  EyeOff, Layers as LayersIcon, Image as ImageIcon,
  Component, BarChart3, Info, Smile, Star, Plus, Minus,
  Copy, Check, X, Trash2, FileBox, RotateCw,
  Upload, AlignLeft, AlignRight, AlignVerticalJustifyCenter,
  AlignHorizontalJustifyCenter, Group, Ungroup, ClipboardPaste,
  ArrowUpToLine, ArrowDownToLine, MousePointer2,
  ChevronRight, ChevronLeft, ChevronDown, Monitor, Play, Link,
  FlipHorizontal2, FlipVertical2, Shapes, Sparkles, Settings, Wand2,
  Zap, Database, Wifi, Crop, Globe2, Code2, FileJson, Download, ClipboardCheck,
  ArrowLeftRight, ArrowUpDown, Maximize, Proportions,
  PanelTop, Layers2, FileCode2, Folder, FolderPlus, Network,
  Menu as MenuIcon, MoreHorizontal,
} from 'lucide-react';
import { ScriptEditorModal } from './ScriptEditorModal';
import { ImageWithFallback } from './figma/ImageWithFallback';
import {
  listCustomComponents, subscribeCustomComponents,
  type CustomComponentMeta, type CustomPropSchema,
} from './customComponentStore';
import { LayoutPanel, LayoutThumb, type LayoutMeta } from './LayoutPanel';
import { DynamicDataPanel } from './DynamicDataPanel';
import type { CanvasElement, ScriptItem, RightTab } from './editor/editorTypes';
import { parseFunctionNames, SCRIPT_EVENT_TYPES } from './editor/editorTypes';
import {
  ModalPreviewThumb, TabPreviewThumb,
  CanvasModalElement, CanvasTabsElement,
  CustomElementRender, SourceStatRow,
} from './editor/CanvasElements';

interface EditorPageProps {
  projectName: string;
  onBackHome: () => void;
}

type LeftTab = 'layers' | 'layout' | 'materials' | 'components' | 'templates';
type MaterialCat = 'border' | 'title' | 'icon' | 'subtitle' | 'button' | 'decor' | 'bg' | 'other';
type ComponentCat = 'chart' | 'info' | 'icon' | 'image' | 'menu' | 'other';

interface ResizeState {
  id: string;
  handle: string;
  startMouseX: number;
  startMouseY: number;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
}

interface ToastMsg { id: number; text: string; type: 'info' | 'success' | 'error'; }

const MATERIAL_CATS: { key: MaterialCat; label: string }[] = [
  { key: 'border', label: '边框' },
  { key: 'title', label: '标题' },
  { key: 'icon', label: '图标' },
  { key: 'subtitle', label: '小标题' },
  { key: 'button', label: '按钮' },
  { key: 'decor', label: '装饰' },
  { key: 'bg', label: '纯背景' },
  { key: 'other', label: '其他' },
];

const TEMPLATE_THUMBS = [
  { id: 't1', name: '加气站监控', accent: '#1677ff', bg: 'linear-gradient(135deg,#03142d,#1a3a6e)' },
  { id: 't2', name: '智慧能源', accent: '#06b6d4', bg: 'linear-gradient(135deg,#0a1f3e,#0e3a5f)' },
  { id: 't3', name: '工业仪表', accent: '#22c55e', bg: 'linear-gradient(135deg,#021a1f,#0f3b3a)' },
  { id: 't4', name: '数据分析', accent: '#a855f7', bg: 'linear-gradient(135deg,#160d2e,#3b1c5a)' },
  { id: 't5', name: '物联网络', accent: '#f97316', bg: 'linear-gradient(135deg,#2a1502,#5e2a07)' },
  { id: 't6', name: '管网拓扑', accent: '#eab308', bg: 'linear-gradient(135deg,#1f1602,#3d2c08)' },
  { id: 't7', name: '城市孪生', accent: '#ec4899', bg: 'linear-gradient(135deg,#1f0e1c,#4a1a3a)' },
  { id: 't8', name: '安全监测', accent: '#ef4444', bg: 'linear-gradient(135deg,#2a0808,#5e1414)' },
];

type TemplateSnapshotEl = Omit<CanvasElement, 'id'>;

const TEMPLATE_SNAPSHOTS: Record<string, TemplateSnapshotEl[]> = {
  't1': [
    { name: '背景底色', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#03142d', rotation: 0 },
    { name: '顶部标题栏', type: 'border', x: 40, y: 16, w: 1840, h: 72, locked: false, visible: true, bg: 'linear-gradient(90deg,#1677ff33,#0ea5e933)', rotation: 0 },
    { name: '站名标题', type: 'text', x: 740, y: 24, w: 440, h: 56, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '加气量趋势图', type: 'chart', x: 60, y: 120, w: 580, h: 360, locked: false, visible: true, bg: '#0a1f3e', rotation: 0 },
    { name: '储罐压力监测', type: 'chart', x: 680, y: 120, w: 560, h: 360, locked: false, visible: true, bg: '#0a1f3e', rotation: 0 },
    { name: '实时告警列表', type: 'border', x: 1280, y: 120, w: 600, h: 360, locked: false, visible: true, bg: '#071629', rotation: 0 },
    { name: '设备状态概览', type: 'chart', x: 60, y: 520, w: 820, h: 280, locked: false, visible: true, bg: '#071629', rotation: 0 },
    { name: '数据汇总面板', type: 'border', x: 920, y: 520, w: 960, h: 280, locked: false, visible: true, bg: '#071629', rotation: 0 },
  ],
  't2': [
    { name: '深色背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#0a1f3e', rotation: 0 },
    { name: '顶部导航栏', type: 'border', x: 0, y: 0, w: 1920, h: 64, locked: false, visible: true, bg: '#051428', rotation: 0 },
    { name: '能源标题', type: 'text', x: 780, y: 10, w: 360, h: 44, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '能耗折线图', type: 'chart', x: 40, y: 100, w: 900, h: 400, locked: false, visible: true, bg: '#051428', rotation: 0 },
    { name: '能源分布饼图', type: 'chart', x: 980, y: 100, w: 900, h: 400, locked: false, visible: true, bg: '#051428', rotation: 0 },
    { name: '统计指标卡A', type: 'border', x: 40, y: 540, w: 420, h: 240, locked: false, visible: true, bg: '#051428', rotation: 0 },
    { name: '统计指标卡B', type: 'border', x: 500, y: 540, w: 420, h: 240, locked: false, visible: true, bg: '#051428', rotation: 0 },
    { name: '告警信息流', type: 'border', x: 960, y: 540, w: 920, h: 240, locked: false, visible: true, bg: '#051428', rotation: 0 },
  ],
  't3': [
    { name: '工业背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#021a1f', rotation: 0 },
    { name: '仪表面板框', type: 'border', x: 0, y: 0, w: 1920, h: 1080, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '系统标题', type: 'text', x: 760, y: 20, w: 400, h: 50, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '主仪表盘A', type: 'chart', x: 80, y: 100, w: 380, h: 380, locked: false, visible: true, bg: '#0a2820', rotation: 0 },
    { name: '主仪表盘B', type: 'chart', x: 500, y: 100, w: 380, h: 380, locked: false, visible: true, bg: '#0a2820', rotation: 0 },
    { name: '主仪表盘C', type: 'chart', x: 920, y: 100, w: 380, h: 380, locked: false, visible: true, bg: '#0a2820', rotation: 0 },
    { name: '主仪表盘D', type: 'chart', x: 1340, y: 100, w: 540, h: 380, locked: false, visible: true, bg: '#0a2820', rotation: 0 },
    { name: '流程状态图', type: 'chart', x: 80, y: 520, w: 1800, h: 320, locked: false, visible: true, bg: '#0a2820', rotation: 0 },
  ],
  't4': [
    { name: '深紫背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#160d2e', rotation: 0 },
    { name: '分析标题', type: 'text', x: 700, y: 20, w: 520, h: 50, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '趋势主图', type: 'chart', x: 40, y: 90, w: 1200, h: 420, locked: false, visible: true, bg: '#1f1048', rotation: 0 },
    { name: '数据分布', type: 'chart', x: 1280, y: 90, w: 600, h: 420, locked: false, visible: true, bg: '#1f1048', rotation: 0 },
    { name: '关键指标A', type: 'border', x: 40, y: 550, w: 280, h: 200, locked: false, visible: true, bg: '#1f1048', rotation: 0 },
    { name: '关键指标B', type: 'border', x: 360, y: 550, w: 280, h: 200, locked: false, visible: true, bg: '#1f1048', rotation: 0 },
    { name: '���键指标C', type: 'border', x: 680, y: 550, w: 280, h: 200, locked: false, visible: true, bg: '#1f1048', rotation: 0 },
    { name: '预测分析图', type: 'chart', x: 1000, y: 550, w: 880, h: 200, locked: false, visible: true, bg: '#1f1048', rotation: 0 },
  ],
  't5': [
    { name: 'IoT背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#2a1502', rotation: 0 },
    { name: '拓扑标题', type: 'text', x: 760, y: 20, w: 400, h: 50, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '网络拓扑图', type: 'chart', x: 40, y: 90, w: 800, h: 600, locked: false, visible: true, bg: '#3d2005', rotation: 0 },
    { name: '设备列表', type: 'border', x: 880, y: 90, w: 560, h: 600, locked: false, visible: true, bg: '#3d2005', rotation: 0 },
    { name: '告警统计', type: 'chart', x: 1480, y: 90, w: 400, h: 290, locked: false, visible: true, bg: '#3d2005', rotation: 0 },
    { name: '在线率', type: 'chart', x: 1480, y: 400, w: 400, h: 290, locked: false, visible: true, bg: '#3d2005', rotation: 0 },
    { name: '流量趋势', type: 'chart', x: 40, y: 730, w: 1840, h: 200, locked: false, visible: true, bg: '#3d2005', rotation: 0 },
  ],
  't6': [
    { name: '调度背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#1f1602', rotation: 0 },
    { name: '管网总图', type: 'chart', x: 40, y: 80, w: 1120, h: 600, locked: false, visible: true, bg: '#2d2006', rotation: 0 },
    { name: '调度标题', type: 'text', x: 720, y: 20, w: 480, h: 50, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '压力监测', type: 'chart', x: 1200, y: 80, w: 680, h: 280, locked: false, visible: true, bg: '#2d2006', rotation: 0 },
    { name: '流量统计', type: 'chart', x: 1200, y: 400, w: 680, h: 280, locked: false, visible: true, bg: '#2d2006', rotation: 0 },
    { name: '历史趋势', type: 'chart', x: 40, y: 720, w: 920, h: 220, locked: false, visible: true, bg: '#2d2006', rotation: 0 },
    { name: '调度日志', type: 'border', x: 1000, y: 720, w: 880, h: 220, locked: false, visible: true, bg: '#2d2006', rotation: 0 },
  ],
  't7': [
    { name: '城市背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#1f0e1c', rotation: 0 },
    { name: '城市孪生标题', type: 'text', x: 660, y: 16, w: 600, h: 56, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '3D城市视图', type: 'chart', x: 300, y: 90, w: 1320, h: 500, locked: false, visible: true, bg: '#2d1030', rotation: 0 },
    { name: '人口热力图', type: 'chart', x: 40, y: 90, w: 240, h: 500, locked: false, visible: true, bg: '#2d1030', rotation: 0 },
    { name: '环境指数', type: 'chart', x: 1640, y: 90, w: 240, h: 500, locked: false, visible: true, bg: '#2d1030', rotation: 0 },
    { name: '交通流量', type: 'chart', x: 40, y: 630, w: 580, h: 300, locked: false, visible: true, bg: '#2d1030', rotation: 0 },
    { name: '能源消耗', type: 'chart', x: 660, y: 630, w: 580, h: 300, locked: false, visible: true, bg: '#2d1030', rotation: 0 },
    { name: '安全事件', type: 'border', x: 1280, y: 630, w: 600, h: 300, locked: false, visible: true, bg: '#2d1030', rotation: 0 },
  ],
  't8': [
    { name: '安全背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#2a0808', rotation: 0 },
    { name: '安全监测标题', type: 'text', x: 680, y: 16, w: 560, h: 56, locked: false, visible: true, bg: 'transparent', rotation: 0 },
    { name: '告警总览', type: 'chart', x: 40, y: 90, w: 600, h: 400, locked: false, visible: true, bg: '#3d0c0c', rotation: 0 },
    { name: '危险等级分布', type: 'chart', x: 680, y: 90, w: 560, h: 400, locked: false, visible: true, bg: '#3d0c0c', rotation: 0 },
    { name: '事件时间线', type: 'chart', x: 1280, y: 90, w: 600, h: 400, locked: false, visible: true, bg: '#3d0c0c', rotation: 0 },
    { name: '实时监控A', type: 'monitor', x: 40, y: 530, w: 440, h: 260, locked: false, visible: true, bg: '#000', rotation: 0 },
    { name: '实时监控B', type: 'monitor', x: 520, y: 530, w: 440, h: 260, locked: false, visible: true, bg: '#000', rotation: 0 },
    { name: '处置记录', type: 'border', x: 1000, y: 530, w: 880, h: 260, locked: false, visible: true, bg: '#3d0c0c', rotation: 0 },
  ],
};

const COMPONENT_CATS: { key: ComponentCat; label: string; icon: any }[] = [
  { key: 'chart', label: '图表', icon: BarChart3 },
  { key: 'info',  label: '信息', icon: Info },
  { key: 'icon',  label: '图标', icon: Smile },
  { key: 'image', label: '图片', icon: ImageIcon },
  { key: 'menu',  label: '菜单', icon: MenuIcon },
  { key: 'other', label: '其他', icon: MoreHorizontal },
];

interface ComponentItem { name: string; subtype: string; }
interface ComponentSubGroup { label: string; items: ComponentItem[]; }
const COMPONENT_GROUPS: Record<'text' | 'list' | 'control', ComponentSubGroup[]> = {
  text: [
    { label: '文本', items: [
      { name: '普通文本',     subtype: 'plain-text' },
      { name: '渐变文字',     subtype: 'gradient-text' },
      { name: '弹幕文字',     subtype: 'marquee-text' },
      { name: '信息组合',     subtype: 'info-combo' },
    ]},
  ],
  list: [
    { label: '列表', items: [
      { name: '轮播列表',     subtype: 'carousel-list' },
      { name: '基础列表',     subtype: 'basic-list' },
    ]},
  ],
  control: [
    { label: '输入类', items: [
      { name: '文本输入框',     subtype: 'input-text' },
      { name: '数字输入框',     subtype: 'input-number' },
      { name: '日期选择器',     subtype: 'input-date' },
      { name: '时间选择器',     subtype: 'input-time' },
      { name: '日期范围选择器', subtype: 'input-daterange' },
    ]},
    { label: '选择类', items: [
      { name: '下拉选择器',   subtype: 'select-dropdown' },
      { name: '单选',         subtype: 'select-radio' },
      { name: '多选',         subtype: 'select-checkbox' },
      { name: '开关',         subtype: 'select-switch' },
      { name: '滑块',         subtype: 'select-slider' },
    ]},
    { label: '触发类', items: [
      { name: '标签选择器',   subtype: 'trigger-tabs' },
      { name: '翻页器',       subtype: 'trigger-pager' },
      { name: '按钮',         subtype: 'trigger-button' },
    ]},
    { label: '展示类', items: [
      { name: '文本标签',     subtype: 'display-label' },
      { name: '数字翻牌器',   subtype: 'display-flipper' },
      { name: '进度条',       subtype: 'display-progress' },
    ]},
  ],
};

const TREE_ITEMS = [
  { name: '树图1', desc: '基础树形结构' },
  { name: '树图2', desc: '层级折叠树' },
  { name: '树图3', desc: '左右双向树' },
  { name: '树图4', desc: '径向树图' },
  { name: '树图5', desc: '组织架构图' },
  { name: '树图6', desc: '矩形树图' },
];

const CHART_SUB = ['全部', '柱状图', '折线图', '饼图', '散点图', '地图', '时间轴', '更多', '我的'];
const INFO_SUB = ['全部', '文本', '列表', '控件', '更多'];
const ICON_LIBS = ['Element', 'Ant', 'Bootstrap'];
const COMP_LIBS = [
  { key: '全部',       color: '' },
  { key: 'Element UI', color: '#42b983' },
  { key: 'Ant Design', color: '#1677ff' },
  { key: 'Bootstrap',  color: '#7952b3' },
] as const;

const CHART_ITEMS = [
  { name: '基础柱状图', cat: '柱状图' },
  { name: '堆叠柱状图', cat: '柱状图' },
  { name: '横向柱状图', cat: '柱状图' },
  { name: '渐变柱状图', cat: '柱状图' },
  { name: '基础折线图', cat: '折线图' },
  { name: '平滑折线图', cat: '折线图' },
  { name: '面积图', cat: '折线图' },
  { name: '基础饼图', cat: '饼图' },
  { name: '环形饼图', cat: '饼图' },
  { name: '玫瑰饼图', cat: '饼图' },
  { name: '散点图', cat: '散点图' },
  { name: '气泡图', cat: '散点图' },
  { name: '地标图', cat: '地图' },
  { name: '热力图', cat: '地图' },
  { name: '区域图', cat: '地图' },
  { name: '轨迹图', cat: '地图' },
  { name: '关系图', cat: '更多' },
  { name: '气泡图', cat: '更多' },
];

const INFO_ITEMS: Record<string, string[]> = {
  '文本': ['普通文字', '渐变文本', '弹幕文字', '信息组合'],
  '列表': ['基础轮播列表', '简易轮播'],
  '控件': ['文字输入框', '数字输入框', '时间选择器', '下拉选择器', '标���选择器', '弹窗控件', 'Tab标签页'],
  '更多': ['图片', '轮播图', '视频', '监控', '远程网页'],
};

const initialElements = (): CanvasElement[] => [
  { id: 'e1', name: '页面背景', type: 'shape', x: 0, y: 0, w: 1920, h: 1080, locked: true, visible: true, bg: '#03142d' },
  { id: 'e2', name: '顶部标题栏', type: 'border', x: 60, y: 40, w: 1800, h: 80, locked: false, visible: true, bg: 'linear-gradient(90deg,#1677ff33,#0ea5e933)' },
  { id: 'e3', name: '加气量趋势图', type: 'chart', x: 80, y: 160, w: 540, h: 320, locked: false, visible: true, bg: '#0a1f3e' },
  { id: 'e4', name: '储罐压力监测', type: 'chart', x: 660, y: 160, w: 540, h: 320, locked: false, visible: true, bg: '#0a1f3e' },
  { id: 'e5', name: '加气站标题', type: 'text', x: 760, y: 60, w: 400, h: 40, locked: false, visible: true, bg: 'transparent' },
];

// Resize handle definitions
const RESIZE_HANDLES = [
  { h: 'nw', style: { top: -5, left: -5, cursor: 'nw-resize' } },
  { h: 'n',  style: { top: -5, left: '50%', transform: 'translateX(-50%)', cursor: 'n-resize' } },
  { h: 'ne', style: { top: -5, right: -5, cursor: 'ne-resize' } },
  { h: 'e',  style: { top: '50%', right: -5, transform: 'translateY(-50%)', cursor: 'e-resize' } },
  { h: 'se', style: { bottom: -5, right: -5, cursor: 'se-resize' } },
  { h: 's',  style: { bottom: -5, left: '50%', transform: 'translateX(-50%)', cursor: 's-resize' } },
  { h: 'sw', style: { bottom: -5, left: -5, cursor: 'sw-resize' } },
  { h: 'w',  style: { top: '50%', left: -5, transform: 'translateY(-50%)', cursor: 'w-resize' } },
] as const;

export function EditorPage({ projectName, onBackHome }: EditorPageProps) {
  const [name, setName] = useState(projectName);
  const [editingName, setEditingName] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftTab>('layers');
  const [materialCat, setMaterialCat] = useState<MaterialCat>('border');
  const [componentCat, setComponentCat] = useState<ComponentCat>('chart');
  const [chartSub, setChartSub] = useState('全部');
  const [customComps, setCustomComps] = useState<CustomComponentMeta[]>(() => listCustomComponents());
  useEffect(() => subscribeCustomComponents(() => setCustomComps(listCustomComponents())), []);
  const [infoSub, setInfoSub] = useState('全部');
  const [iconLib, setIconLib] = useState('Ant');
  const [compLibFilter, setCompLibFilter] = useState<'全部' | 'Element UI' | 'Ant Design' | 'Bootstrap'>('全部');
  const [rightTab, setRightTab] = useState<RightTab>('custom');
  const [layerSearch, setLayerSearch] = useState('');
  const [layerFolders, setLayerFolders] = useState<{id:string;name:string;collapsed?:boolean}[]>([]);
  const [renamingFolder, setRenamingFolder] = useState<string|null>(null);

  const [elements, setElements] = useState<CanvasElement[]>(initialElements);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [marquee, setMarquee] = useState<{x0:number;y0:number;x1:number;y1:number}|null>(null);
  const [editingTextId, setEditingTextId] = useState<string|null>(null);
  const [elementTexts, setElementTexts] = useState<Record<string,string>>({});
  const [pages, setPages] = useState([{ id: 'p1', name: '页面1' }]);
  const [currentPage, setCurrentPage] = useState('p1');
  const [zoom, setZoom] = useState(39);
  const [canvasLocked, setCanvasLocked] = useState(false);
  const [canvasW, setCanvasW] = useState(1920);
  const [canvasH, setCanvasH] = useState(1080);
  const [canvasBg, setCanvasBg] = useState('#232324');
  const [canvasBgImage, setCanvasBgImage] = useState<string | null>(null);

  const [rightCollapsed, setRightCollapsed] = useState(false);

  const [viewMode, setViewMode] = useState<'design' | 'source'>('design');
  const [sourceText, setSourceText] = useState('');
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [sourceCopied, setSourceCopied] = useState(false);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [scriptModalOpen, setScriptModalOpen] = useState(false);
  const [elementScripts, setElementScripts] = useState<Record<string,string>>({});
  const [scriptItems, setScriptItems] = useState<Record<string, ScriptItem[]>>({});
  const [editingScriptId, setEditingScriptId] = useState<string | null>(null);
  const [eventBindings, setEventBindings] = useState<Record<string, Record<string, string>>>({});

  // Monitor embed dialog
  const [monitorOpen, setMonitorOpen] = useState(false);
  const [monitorInputUrl, setMonitorInputUrl] = useState('');

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; elId: string | null } | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveAsTplName, setSaveAsTplName] = useState('');

  // Rotation drag state
  const rotateState = useRef<{ id: string; cx: number; cy: number; startAngle: number; startRotation: number } | null>(null);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastRef = useRef(0);

  const undoStack = useRef<CanvasElement[][]>([]);
  const redoStack = useRef<CanvasElement[][]>([]);

  // Drag & Resize state
  const dragState = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const resizeState = useRef<ResizeState | null>(null);
  const layerDragRef = useRef<{ from: number } | null>(null);
  const [layerDragOver, setLayerDragOver] = useState<number | null>(null);

  // File upload refs
  const imageUploadRef = useRef<HTMLInputElement>(null);
  const videoUploadRef = useRef<HTMLInputElement>(null);

  const showToast = (text: string, type: ToastMsg['type'] = 'info') => {
    const id = ++toastRef.current;
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 2500);
  };

  const pushHistory = useCallback((els: CanvasElement[]) => {
    undoStack.current.push(JSON.parse(JSON.stringify(els)));
    if (undoStack.current.length > 50) undoStack.current.shift();
    redoStack.current = [];
  }, []);

  const updateElements = (updater: (prev: CanvasElement[]) => CanvasElement[]) => {
    setElements(prev => {
      pushHistory(prev);
      return updater(prev);
    });
  };

  const handleUndo = () => {
    const prev = undoStack.current.pop();
    if (!prev) { showToast('没有可撤销的操作', 'info'); return; }
    redoStack.current.push(JSON.parse(JSON.stringify(elements)));
    setElements(prev);
    showToast('已撤销', 'success');
  };

  const handleRedo = () => {
    const next = redoStack.current.pop();
    if (!next) { showToast('没有可重做的操作', 'info'); return; }
    undoStack.current.push(JSON.parse(JSON.stringify(elements)));
    setElements(next);
    showToast('已重做', 'success');
  };

  const handleSave = () => setSaveOpen(true);

  const handleGroupSelected = () => {
    if (selectedIds.length < 2) { showToast('请按住 Alt 多选两个或以上要素', 'error'); return; }
    const gid = `g${Date.now()}`;
    updateElements(prev => prev.map(el => selectedIds.includes(el.id) ? { ...el, groupId: gid } : el));
    showToast(`已编组 ${selectedIds.length} 个要素`, 'success');
  };

  const handleUngroupSelected = (elId: string | null) => {
    const target = elements.find(e => e.id === elId);
    if (!target?.groupId) { showToast('该要素未编组', 'error'); return; }
    const gid = target.groupId;
    updateElements(prev => prev.map(el => el.groupId === gid ? { ...el, groupId: undefined } : el));
    showToast('已解组', 'success');
  };
  const serializeView = (): string => {
    const snapshot = {
      version: '1.0.0',
      name,
      canvas: { w: canvasW, h: canvasH, bg: canvasBg, bgImage: canvasBgImage },
      pages, currentPage, zoom,
      elements,
    };
    return JSON.stringify(snapshot, null, 2);
  };

  const applySerialized = (text: string): { ok: boolean; error?: string } => {
    try {
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.elements)) return { ok: false, error: 'JSON 缺少 elements 数组' };
      pushHistory(elements);
      setName(data.name ?? name);
      if (data.canvas) {
        if (typeof data.canvas.w === 'number') setCanvasW(data.canvas.w);
        if (typeof data.canvas.h === 'number') setCanvasH(data.canvas.h);
        if (typeof data.canvas.bg === 'string') setCanvasBg(data.canvas.bg);
        if (data.canvas.bgImage !== undefined) setCanvasBgImage(data.canvas.bgImage);
      }
      if (Array.isArray(data.pages)) setPages(data.pages);
      if (typeof data.currentPage === 'string') setCurrentPage(data.currentPage);
      if (typeof data.zoom === 'number') setZoom(data.zoom);
      updateElements(() => data.elements as CanvasElement[]);
      setSelectedId(null); setSelectedIds([]);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err.message || 'JSON 解析失败' };
    }
  };

  const toggleViewMode = () => {
    if (viewMode === 'design') {
      setSourceText(serializeView());
      setSourceError(null);
      setViewMode('source');
    } else {
      const r = applySerialized(sourceText);
      if (!r.ok) { setSourceError(r.error || '解析失败'); showToast(r.error || '解析失败', 'error'); return; }
      setSourceError(null);
      setViewMode('design');
      showToast('已应用 JSON 配置', 'success');
    }
  };

  const handleCopySource = async () => {
    try {
      await navigator.clipboard.writeText(sourceText);
      setSourceCopied(true);
      setTimeout(() => setSourceCopied(false), 1500);
    } catch {
      showToast('复制失败', 'error');
    }
  };

  const handleDownloadSource = () => {
    const blob = new Blob([sourceText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${name || 'view'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFormatSource = () => {
    try { setSourceText(JSON.stringify(JSON.parse(sourceText), null, 2)); setSourceError(null); }
    catch (err: any) { setSourceError(err.message); }
  };

  const handlePreview = () => {
    const w = window.open('', '_blank');
    if (w) {
      w.document.write(`<html><head><title>${name} - 预览</title><style>body{margin:0;background:#03142d;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;gap:16px}h1{color:#4a9eff}</style></head><body><h1>${name}</h1><p>预览模式 · ${canvasW} × ${canvasH}</p><p style="color:#8ba8c8">画布元素 ${elements.length} 个</p></body></html>`);
      w.document.close();
    }
  };

  const selected = elements.find(e => e.id === selectedId) || null;
  const filteredLayers = elements.filter(e => e.name.toLowerCase().includes(layerSearch.toLowerCase()));

  const onSidebarDragStart = (e: React.DragEvent, payload: { type: CanvasElement['type']; name: string; bg?: string; preview?: string; customMeta?: CustomComponentMeta; layoutMeta?: any; defaultW?: number; defaultH?: number; subtype?: string }) => {
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const canvasRef = useRef<HTMLDivElement>(null);

  const onCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('application/json');
    if (!data) return;
    const payload = JSON.parse(data);
    const rect = canvasRef.current!.getBoundingClientRect();
    const scale = zoom / 100;
    const x = Math.round((e.clientX - rect.left) / scale - 100);
    const y = Math.round((e.clientY - rect.top) / scale - 60);
    const isTpl = payload.type === 'template';
    const isCustom = payload.type === 'custom';
    const isLayout = payload.type === 'layout';
    const meta: CustomComponentMeta | undefined = payload.customMeta;
    const defaultProps: Record<string, any> = {};
    if (isCustom && meta) {
      meta.props.forEach(p => { defaultProps[p.key] = p.default; });
    }
    const newEl: CanvasElement = {
      id: `e${Date.now()}`,
      name: payload.name,
      type: payload.type,
      x: Math.max(0, x), y: Math.max(0, y),
      w: isLayout ? (payload.defaultW || 800) : isCustom && meta ? meta.defaultSize.w : isTpl ? 600 : payload.type === 'text' ? 300 : payload.type === 'modal' ? 480 : payload.type === 'tabs' ? 400 : 320,
      h: isLayout ? (payload.defaultH || 480) : isCustom && meta ? meta.defaultSize.h : isTpl ? 360 : payload.type === 'text' ? 60 : payload.type === 'modal' ? 320 : payload.type === 'tabs' ? 260 : 200,
      locked: false, visible: true,
      bg: payload.bg || (isLayout ? 'transparent' : '#0a1f3e'),
      preview: payload.preview,
      rotation: 0,
      customMeta: meta,
      customProps: isCustom ? defaultProps : undefined,
      layoutMeta: payload.layoutMeta,
      subtype: payload.subtype,
    };
    updateElements(prev => [...prev, newEl]);
    setSelectedId(newEl.id);
    setSelectedIds([newEl.id]);
    showToast(`已添加：${payload.name}`, 'success');
  };

  // Element drag inside canvas
  const onElementMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
    if (el.locked) return;
    e.stopPropagation();
    if (e.altKey) {
      // Multi-select with Alt key
      setSelectedIds(prev =>
        prev.includes(el.id) ? prev.filter(id => id !== el.id) : [...prev, el.id]
      );
      setSelectedId(el.id);
    } else {
      setSelectedId(el.id);
      setSelectedIds([el.id]);
    }
    const rect = canvasRef.current!.getBoundingClientRect();
    const scale = zoom / 100;
    dragState.current = {
      id: el.id,
      offsetX: (e.clientX - rect.left) / scale - el.x,
      offsetY: (e.clientY - rect.top) / scale - el.y,
    };
    pushHistory(elements);
  };

  // Resize handle mouse down
  const onResizeHandleMouseDown = (e: React.MouseEvent, el: CanvasElement, handle: string) => {
    e.stopPropagation();
    e.preventDefault();
    pushHistory(elements);
    resizeState.current = {
      id: el.id,
      handle,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startX: el.x,
      startY: el.y,
      startW: el.w,
      startH: el.h,
    };
  };

  const onRotateHandleMouseDown = (e: React.MouseEvent, el: CanvasElement) => {
    e.stopPropagation();
    e.preventDefault();
    pushHistory(elements);
    const rect = canvasRef.current!.getBoundingClientRect();
    const scale = zoom / 100;
    const cx = rect.left + (el.x + el.w / 2) * scale;
    const cy = rect.top + (el.y + el.h / 2) * scale;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
    rotateState.current = { id: el.id, cx, cy, startAngle, startRotation: el.rotation || 0 };
  };

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      // Rotate takes priority
      if (rotateState.current) {
        const { id, cx, cy, startAngle, startRotation } = rotateState.current;
        const a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
        const next = Math.round(startRotation + (a - startAngle));
        setElements(prev => prev.map(el => el.id === id ? { ...el, rotation: next } : el));
        return;
      }
      // Resize takes priority over drag
      if (resizeState.current) {
        const { id, handle, startMouseX, startMouseY, startX, startY, startW, startH } = resizeState.current;
        const scale = zoom / 100;
        const dx = (e.clientX - startMouseX) / scale;
        const dy = (e.clientY - startMouseY) / scale;
        let newX = startX, newY = startY, newW = startW, newH = startH;
        if (handle.includes('e')) newW = Math.max(20, startW + dx);
        if (handle.includes('w')) { newW = Math.max(20, startW - dx); newX = startX + startW - newW; }
        if (handle.includes('s')) newH = Math.max(20, startH + dy);
        if (handle.includes('n')) { newH = Math.max(20, startH - dy); newY = startY + startH - newH; }
        setElements(prev => prev.map(el => el.id === id
          ? { ...el, x: Math.round(newX), y: Math.round(newY), w: Math.round(newW), h: Math.round(newH) }
          : el
        ));
        return;
      }
      if (!dragState.current || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const scale = zoom / 100;
      const x = Math.round((e.clientX - rect.left) / scale - dragState.current.offsetX);
      const y = Math.round((e.clientY - rect.top) / scale - dragState.current.offsetY);
      setElements(prev => prev.map(el => el.id === dragState.current!.id ? { ...el, x, y } : el));
    };
    const handleUp = () => { dragState.current = null; resizeState.current = null; rotateState.current = null; };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => { window.removeEventListener('mousemove', handleMove); window.removeEventListener('mouseup', handleUp); };
  }, [zoom]);

  useEffect(() => {
    const h = () => setContextMenu(null);
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, []);

  // ── Keyboard event dispatch for bound scripts ──
  useEffect(() => {
    const matchHotkey = (e: KeyboardEvent, hotkey: string) => {
      if (!hotkey) return false;
      const parts = hotkey.split('+');
      const key = parts[parts.length - 1];
      const want = { Ctrl: false, Shift: false, Alt: false, Meta: false };
      parts.slice(0, -1).forEach(p => { if (p in want) (want as any)[p] = true; });
      if (e.ctrlKey !== want.Ctrl) return false;
      if (e.shiftKey !== want.Shift) return false;
      if (e.altKey !== want.Alt) return false;
      if (e.metaKey !== want.Meta) return false;
      const ek = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      return ek === key;
    };
    const dispatch = (kind: 'keydown' | 'keyup', e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      if (tgt && /input|textarea|select/i.test(tgt.tagName)) return;
      Object.entries(eventBindings).forEach(([elId, binds]) => {
        const isSelected = elId === selectedId;
        SCRIPT_EVENT_TYPES.forEach(ev => {
          if (ev.kind !== 'keyboard') return;
          const fn = binds[ev.key];
          if (!fn) return;
          const scope = binds[`${ev.key}__scope`] || 'selected';
          if (scope === 'selected' && !isSelected) return;
          const hotkey = binds[`${ev.key}__hotkey`] || '';
          const isHotkeyEvt = ev.key === 'onHotkey';
          if (isHotkeyEvt && !matchHotkey(e, hotkey)) return;
          if (!isHotkeyEvt) {
            if (kind === 'keydown' && ev.key !== 'onKeyDown') return;
            if (kind === 'keyup' && ev.key !== 'onKeyUp') return;
            if (hotkey && !matchHotkey(e, hotkey)) return;
          }
          // eslint-disable-next-line no-console
          console.log(`[event] ${elId} ${ev.key} → ${fn}`, { key: e.key });
        });
      });
    };
    const onDown = (e: KeyboardEvent) => dispatch('keydown', e);
    const onUp = (e: KeyboardEvent) => dispatch('keyup', e);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  }, [eventBindings, selectedId]);

  const onElContextMenu = (e: React.MouseEvent, elId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(elId);
    setContextMenu({ x: e.clientX, y: e.clientY, elId });
  };

  const deleteElement = (id: string) => {
    updateElements(prev => prev.filter(el => el.id !== id));
    if (selectedId === id) { setSelectedId(null); setSelectedIds([]); }
    showToast('已删除', 'success');
  };

  const copyElement = (id: string) => {
    const el = elements.find(e => e.id === id);
    if (!el) return;
    const copy = { ...el, id: `e${Date.now()}`, x: el.x + 30, y: el.y + 30, name: el.name + ' 副本' };
    updateElements(prev => [...prev, copy]);
    setSelectedId(copy.id);
    setSelectedIds([copy.id]);
    showToast('已复制', 'success');
  };

  const alignElement = (mode: 'h-center' | 'v-center' | 'left' | 'right' | 'top' | 'bottom') => {
    if (!selected) return;
    updateElements(prev => prev.map(el => {
      if (el.id !== selected.id) return el;
      switch (mode) {
        case 'h-center': return { ...el, x: Math.round((canvasW - el.w) / 2) };
        case 'v-center': return { ...el, y: Math.round((canvasH - el.h) / 2) };
        case 'left': return { ...el, x: 0 };
        case 'right': return { ...el, x: canvasW - el.w };
        case 'top': return { ...el, y: 0 };
        case 'bottom': return { ...el, y: canvasH - el.h };
      }
    }));
  };

  const toggleLayerLock = (id: string) => setElements(prev => prev.map(el => el.id === id ? { ...el, locked: !el.locked } : el));
  const toggleLayerVisible = (id: string) => setElements(prev => prev.map(el => el.id === id ? { ...el, visible: !el.visible } : el));
  const renameLayer = (id: string, newName: string) => setElements(prev => prev.map(el => el.id === id ? { ...el, name: newName } : el));

  const reorderLayers = (from: number, to: number) => {
    if (from === to) return;
    setElements(prev => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const handleAddPage = () => {
    const id = `p${Date.now()}`;
    setPages(prev => [...prev, { id, name: `页面${prev.length + 1}` }]);
    setCurrentPage(id);
    showToast('已新增页面', 'success');
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setCanvasBgImage(ev.target!.result as string);
    reader.readAsDataURL(file);
    showToast('背景已上传', 'success');
  };

  // Image upload to canvas
  const handleImageUploadForCanvas = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target!.result as string;
      const newEl: CanvasElement = {
        id: `e${Date.now()}`, name: file.name, type: 'image',
        x: 100, y: 100, w: 400, h: 300,
        locked: false, visible: true, bg: 'transparent', preview: dataUrl,
      };
      updateElements(prev => [...prev, newEl]);
      setSelectedId(newEl.id); setSelectedIds([newEl.id]);
      showToast(`图片已添加: ${file.name}`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Video upload to canvas
  const handleVideoUploadForCanvas = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target!.result as string;
      const newEl: CanvasElement = {
        id: `e${Date.now()}`, name: file.name, type: 'video',
        x: 100, y: 100, w: 500, h: 300,
        locked: false, visible: true, bg: '#000', preview: dataUrl,
      };
      updateElements(prev => [...prev, newEl]);
      setSelectedId(newEl.id); setSelectedIds([newEl.id]);
      showToast(`视频已添加: ${file.name}`, 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Monitor embed
  const handleMonitorEmbed = () => {
    if (!monitorInputUrl.trim()) { showToast('请输入视频流地址', 'error'); return; }
    const newEl: CanvasElement = {
      id: `e${Date.now()}`, name: '监控视频', type: 'monitor',
      x: 100, y: 100, w: 640, h: 360,
      locked: false, visible: true, bg: '#000', preview: monitorInputUrl,
    };
    updateElements(prev => [...prev, newEl]);
    setSelectedId(newEl.id); setSelectedIds([newEl.id]);
    setMonitorOpen(false); setMonitorInputUrl('');
    showToast('监控已嵌入', 'success');
  };

  const handleMediaItemClick = (label: string) => {
    if (label === '图片') imageUploadRef.current?.click();
    else if (label === '视频') videoUploadRef.current?.click();
    else if (label === '监控') setMonitorOpen(true);
  };

  const previewURL = `https://preview.figma-make.com/p/${projectName.replace(/\s+/g, '-').toLowerCase()}-${Math.random().toString(36).slice(2, 8)}`;

  const MATERIAL_DATA: Record<MaterialCat, { id: number; name: string }[]> = {
    border: [
      { id: 0, name: '四角标记边框' }, { id: 1, name: '虚线边框' }, { id: 2, name: '双线边框' },
      { id: 3, name: '科技切角框' }, { id: 4, name: '发光边框' }, { id: 5, name: '电路板框' },
      { id: 6, name: '圆点角边框' }, { id: 7, name: '扫描线框' },
    ],
    title: [
      { id: 0, name: '渐变下划标题' }, { id: 1, name: '左竖线标题' }, { id: 2, name: '菱形前缀标题' },
      { id: 3, name: '双横线标题' }, { id: 4, name: '渐变文字标题' }, { id: 5, name: '荧光发光标题' },
    ],
    icon: [
      { id: 0, name: '系统图标-01' }, { id: 1, name: '系统图标-02' }, { id: 2, name: '系统图标-03' },
      { id: 3, name: '系统图标-04' }, { id: 4, name: '系统图标-05' }, { id: 5, name: '系统图标-06' },
      { id: 6, name: '系统图标-07' }, { id: 7, name: '系统图标-08' }, { id: 8, name: '系统图标-09' },
      { id: 9, name: '系统图标-10' },
    ],
    subtitle: [
      { id: 0, name: '横线副标题' }, { id: 1, name: '箭头副标题' }, { id: 2, name: '圆点副标题' },
      { id: 3, name: '下划线副标题' }, { id: 4, name: '竖线副标题' }, { id: 5, name: '全大写副标题' },
    ],
    button: [
      { id: 0, name: '渐变主按钮' }, { id: 1, name: '线框按钮' }, { id: 2, name: '危险按钮' },
      { id: 3, name: '成功按钮' }, { id: 4, name: '圆角胶囊' }, { id: 5, name: '警告按钮' },
    ],
    decor: [
      { id: 0, name: '同心圆环' }, { id: 1, name: '旋转菱形' }, { id: 2, name: '扫描横线' },
      { id: 3, name: '六边形框' }, { id: 4, name: '点阵装饰' }, { id: 5, name: '波浪线' },
      { id: 6, name: '辐射线条' }, { id: 7, name: '括号装饰' },
    ],
    bg: [
      { id: 0, name: '深蓝渐变背景' }, { id: 1, name: '青色渐变背景' }, { id: 2, name: '紫色渐变背景' }, { id: 3, name: '绿色渐变背景' },
    ],
    other: [
      { id: 0, name: '其他素材-01' }, { id: 1, name: '其他素材-02' }, { id: 2, name: '其他素材-03' }, { id: 3, name: '其他素材-04' },
    ],
  };
  const materialItems = MATERIAL_DATA[materialCat];
  const activeChartItems = chartSub === '全部' ? CHART_ITEMS : CHART_ITEMS.filter(c => c.cat === chartSub);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#03142d] text-[#e8f4ff] select-none">
      {/* Hidden file inputs */}
      <input ref={imageUploadRef} type="file" accept="image/*" className="hidden" onChange={handleImageUploadForCanvas} />
      <input ref={videoUploadRef} type="file" accept="video/*" className="hidden" onChange={handleVideoUploadForCanvas} />

      {/* Toasts */}
      <div className="fixed top-4 right-4 z-[300] flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className={`px-4 py-2.5 rounded-lg text-sm text-white shadow-2xl pointer-events-auto flex items-center gap-2
            ${t.type === 'success' ? 'bg-[#237804]' : t.type === 'error' ? 'bg-[#a8071a]' : 'bg-[#1677ff]'}`}>
            {t.type === 'success' && <Check className="w-4 h-4" />}
            {t.text}
          </div>
        ))}
      </div>

      {/* ── Header ──────────────────────────────────────────── */}
      <header className="h-[60px] shrink-0 flex items-center justify-between px-4 bg-[#0e1d38] border-b border-[#1a3a6e]">
        <div className="flex items-center gap-2">
          <button
            onClick={onBackHome}
            className="w-9 h-9 rounded-md flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all"
            title="返回首页"
          >
            <Home className="w-4 h-4" />
          </button>

          {editingName ? (
            <input
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              onBlur={() => setEditingName(false)}
              onKeyDown={e => e.key === 'Enter' && setEditingName(false)}
              className="px-2 py-1 rounded bg-[#03142d] border border-[#1677ff] text-sm text-[#e8f4ff] outline-none w-[220px]"
            />
          ) : (
            <span
              onDoubleClick={() => setEditingName(true)}
              className="px-2 py-1 text-sm text-[#e8f4ff] cursor-text hover:bg-[#1a3a6e]/40 rounded"
              title="双击修改"
            >
              {name}
            </span>
          )}

          <div className="h-4 w-px bg-[#1a3a6e] mx-1" />

          <button onClick={handleUndo} title="撤销" className="w-9 h-9 rounded-md flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all">
            <Undo2 className="w-4 h-4" />
          </button>
          <button onClick={handleRedo} title="重做" className="w-9 h-9 rounded-md flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all">
            <Redo2 className="w-4 h-4" />
          </button>
          <button onClick={handleSave} className="flex items-center gap-1.5 px-3 h-9 rounded-md text-sm text-[#4a9eff] bg-[#1677ff]/10 border border-[#1677ff]/30 hover:bg-[#1677ff]/20 transition-all">
            <Save className="w-4 h-4" />
            保存
          </button>
          <div className="ml-3 flex items-center gap-2 px-2.5 h-8 rounded-md bg-[#03142d] border border-[#1a3a6e] text-xs text-[#8ba8c8]">
            <Search className="w-3 h-3" />
            <span>搜索组件</span>
            <span className="ml-2 text-[10px] text-[#4a6a96]">Ctrl+K</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* 源码/界面 滑动切换 */}
          <div className="relative flex items-center h-9 rounded-lg bg-[#03142d] border border-[#1a3a6e] p-[3px]">
            {/* 滑块背景 */}
            <div
              className={`absolute top-[3px] h-[calc(100%-6px)] rounded-md transition-all duration-200 ease-in-out ${
                viewMode === 'source' ? 'bg-[#a855f7]/20 border border-[#a855f7]/50' : 'bg-[#1a3a6e]'
              }`}
              style={{
                width: '50%',
                left: viewMode === 'design' ? '3px' : 'calc(50%)',
              }}
            />
            {/* 界面按钮 */}
            <button
              onClick={() => { if (viewMode === 'source') toggleViewMode(); }}
              title="界面视图"
              className={`relative z-10 w-[52px] h-full flex items-center justify-center rounded-md transition-colors duration-200 ${
                viewMode === 'design' ? 'text-[#4a9eff]' : 'text-[#4a6a96] hover:text-[#8ba8c8]'
              }`}
            >
              <Eye className="w-4 h-4" />
            </button>
            {/* 源码按钮 */}
            <button
              onClick={() => { if (viewMode === 'design') toggleViewMode(); }}
              title="源码视图"
              className={`relative z-10 w-[52px] h-full flex items-center justify-center rounded-md transition-colors duration-200 ${
                viewMode === 'source' ? 'text-[#a855f7]' : 'text-[#4a6a96] hover:text-[#8ba8c8]'
              }`}
            >
              <Code2 className="w-4 h-4" />
            </button>
          </div>
          <button onClick={handlePreview} className="flex items-center gap-1.5 px-4 h-9 rounded-md text-sm text-[#e8f4ff] bg-[#1a3a6e] hover:bg-[#2a4a7e] transition-all">
            <Eye className="w-4 h-4" />
            预览
          </button>
          <button onClick={() => setPublishOpen(true)} className="flex items-center gap-1.5 px-4 h-9 rounded-md text-sm text-white bg-[#1677ff] hover:bg-[#0958d9] transition-all">
            <Globe className="w-4 h-4" />
            发布
          </button>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────── */}
      {viewMode === 'source' ? (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#03142d]">
          <div className="h-10 shrink-0 flex items-center justify-between px-4 border-b border-[#1a3a6e] bg-[#0a1830]">
            <div className="flex items-center gap-2 text-xs text-[#c8dcf8]">
              <FileJson className="w-3.5 h-3.5 text-[#a855f7]" />
              <span>源码视图</span>
              <span className="text-[#4a6a96]">·</span>
              <span className="text-[#4a6a96]">界面已序列化为 JSON 字符串，可直接编辑后应用</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleFormatSource} className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">格式化</button>
              <button onClick={handleCopySource} className="flex items-center gap-1 px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
                {sourceCopied ? <ClipboardCheck className="w-3 h-3" /> : <Code2 className="w-3 h-3" />}
                {sourceCopied ? '已复制' : '复制'}
              </button>
              <button onClick={handleDownloadSource} className="flex items-center gap-1 px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">
                <Download className="w-3 h-3" /> 下载
              </button>
              <button onClick={() => { setSourceText(serializeView()); setSourceError(null); showToast('已重置为当前界面 JSON', 'info'); }} className="px-3 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">重置</button>
              <button onClick={toggleViewMode} className="px-3 h-7 rounded text-[11px] text-white bg-[#1677ff] hover:bg-[#0958d9]">应用并返回界面</button>
            </div>
          </div>
          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 flex font-mono text-[12px] leading-[20px] overflow-auto scrollbar-thin">
              <div className="shrink-0 px-3 py-3 text-right text-[#4a6a96] select-none border-r border-[#1a3a6e] bg-[#0a1830]" aria-hidden>
                {sourceText.split('\n').map((_, i) => <div key={i}>{i + 1}</div>)}
              </div>
              <textarea
                value={sourceText}
                onChange={e => { setSourceText(e.target.value); if (sourceError) setSourceError(null); }}
                spellCheck={false}
                className="flex-1 px-4 py-3 bg-[#03142d] text-[#c8dcf8] outline-none resize-none whitespace-pre"
              />
            </div>
            <div className="w-[320px] shrink-0 border-l border-[#1a3a6e] bg-[#0a1830] p-4 overflow-y-auto scrollbar-thin">
              <div className="text-xs text-[#c8dcf8] mb-3" style={{ fontWeight: 600 }}>视图概览</div>
              <SourceStatRow label="界面名称" value={name} />
              <SourceStatRow label="画布尺寸" value={`${canvasW} × ${canvasH}`} />
              <SourceStatRow label="元素数量" value={String(elements.length)} />
              <SourceStatRow label="页面数" value={String(pages.length)} />
              <SourceStatRow label="JSON 字节" value={`${new Blob([sourceText]).size} B`} />
              <SourceStatRow label="行数" value={String(sourceText.split('\n').length)} />

              <div className="mt-5 mb-2 text-xs text-[#c8dcf8]" style={{ fontWeight: 600 }}>说明</div>
              <ul className="text-[11px] text-[#8ba8c8] leading-relaxed list-disc pl-4 space-y-1.5">
                <li>编辑 JSON 后点击「应用并返回界面」即可反序列化到画布</li>
                <li>JSON 必须包含 <code className="px-1 rounded bg-[#03142d] text-[#4a9eff]">elements</code> 数组</li>
                <li>支持「下载」导出与跨项目导入</li>
                <li>「格式化」会按 2 空格缩进重新排版</li>
              </ul>

              {sourceError && (
                <div className="mt-4 px-3 py-2.5 rounded bg-[#ff4d4f]/10 border border-[#ff4d4f]/40 text-[11px] text-[#ff4d4f] leading-relaxed">
                  <div style={{ fontWeight: 600 }} className="mb-1">解析失败</div>
                  {sourceError}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div className="flex flex-1 overflow-hidden">

        {/* ── Left Vertical Tab Rail ───────────────────────── */}
        <div className="w-[64px] shrink-0 flex flex-col items-center py-3 gap-1 bg-[#0e1d38] border-r border-[#1a3a6e]">
          {([
            { key: 'layers'     as LeftTab, label: '图层', icon: LayersIcon },
            { key: 'layout'     as LeftTab, label: '布局', icon: PanelTop },
            { key: 'materials'  as LeftTab, label: '素材', icon: ImageIcon },
            { key: 'components' as LeftTab, label: '组件', icon: Component },
            { key: 'templates'  as LeftTab, label: '模版', icon: FileBox },
          ] as const).map(t => {
            const Icon = t.icon;
            const active = leftTab === t.key && !leftCollapsed;
            return (
              <button
                key={t.key}
                onClick={() => {
                  if (leftTab === t.key && !leftCollapsed) {
                    setLeftCollapsed(true);
                  } else {
                    setLeftTab(t.key);
                    setLeftCollapsed(false);
                  }
                }}
                className={`w-12 h-14 flex flex-col items-center justify-center gap-1 rounded-lg transition-all
                  ${active ? 'bg-[#1677ff]/15 text-[#4a9eff]' : 'text-[#8ba8c8] hover:bg-[#1677ff]/8 hover:text-[#c8dcf8]'}`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px]">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Left Panel Content (reduced by 1/5: 260→208) ─── */}
        <aside className={`shrink-0 flex flex-col bg-[#0a1830] border-r border-[#1a3a6e] transition-all duration-200 ${leftCollapsed ? 'w-0 border-r-0 overflow-hidden' : 'w-[208px]'}`}>
          {/* LAYERS */}
          {leftTab === 'layers' && (
            <>
              <div className="p-3 border-b border-[#1a3a6e]">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-[#4a6a96] tracking-wider">图层</div>
                  <button
                    title="新建分组"
                    onClick={()=>{
                      const id=`fld-${Date.now()}`;
                      setLayerFolders(p=>[...p,{id,name:'新建分组',collapsed:false}]);
                      setRenamingFolder(id);
                    }}
                    className="text-[#4a6a96] hover:text-[#4a9eff] flex items-center gap-1 text-[10px]">
                    <FolderPlus className="w-3.5 h-3.5"/>新建分组
                  </button>
                </div>
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#4a6a96]" />
                  <input
                    value={layerSearch}
                    onChange={e => setLayerSearch(e.target.value)}
                    placeholder="搜索图层"
                    className="w-full pl-7 pr-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#1677ff]"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin py-1">
                {(() => {
                  const renderLayer = (el: CanvasElement, idx: number, indented: boolean) => (
                    <div key={el.id} draggable
                      onDragStart={()=>{layerDragRef.current={from:idx};}}
                      onDragOver={e=>{e.preventDefault();setLayerDragOver(idx);}}
                      onDrop={e=>{
                        e.stopPropagation();
                        if(layerDragRef.current){
                          const from=layerDragRef.current.from;
                          setElements(p=>{const c=[...p];const[item]=c.splice(from,1);c.splice(idx,0,item);return c;});
                          layerDragRef.current=null; setLayerDragOver(null);
                        }
                      }}
                      onDragEnd={()=>{layerDragRef.current=null;setLayerDragOver(null);}}
                      onClick={()=>setSelectedId(el.id)}
                      className={`flex items-center gap-1.5 mx-1.5 px-2 py-1.5 rounded cursor-pointer transition-all
                        ${indented?'ml-5':''}
                        ${selectedId===el.id?'bg-[#1677ff]/20 text-[#4a9eff]':'text-[#c8dcf8] hover:bg-[#1677ff]/8'}
                        ${layerDragOver===idx?'border-t border-[#1677ff]':''}`}>
                      <div className={`w-2 h-2 rounded-full shrink-0 ${el.type==='chart'?'bg-[#1677ff]':el.type==='image'?'bg-[#22c55e]':el.type==='video'?'bg-[#f97316]':el.type==='monitor'?'bg-[#06b6d4]':'bg-[#8ba8c8]'}`}/>
                      <span className="flex-1 text-xs truncate">{el.name}</span>
                      <button onClick={e=>{e.stopPropagation();toggleLayerVisible(el.id);}} className="text-[#4a6a96] hover:text-[#c8dcf8]">
                        {el.visible?<Eye className="w-3 h-3"/>:<EyeOff className="w-3 h-3"/>}
                      </button>
                      <button onClick={e=>{e.stopPropagation();toggleLayerLock(el.id);}} className="text-[#4a6a96] hover:text-[#c8dcf8]">
                        {el.locked?<Lock className="w-3 h-3 text-[#eab308]"/>:<Unlock className="w-3 h-3"/>}
                      </button>
                    </div>
                  );
                  if (filteredLayers.length===0 && layerFolders.length===0) {
                    return <div className="px-3 py-6 text-xs text-[#4a6a96] text-center">{layerSearch?'无匹配图层':'暂无图层'}</div>;
                  }
                  const ungrouped = filteredLayers
                    .map((el)=>({el, idx: elements.findIndex(e=>e.id===el.id)}))
                    .filter(({el}) => !el.layerFolderId || !layerFolders.some(f=>f.id===el.layerFolderId));
                  return (
                    <>
                      {layerFolders.map(folder => {
                        const items = filteredLayers
                          .map(el=>({el, idx: elements.findIndex(e=>e.id===el.id)}))
                          .filter(({el})=>el.layerFolderId===folder.id);
                        return (
                          <div key={folder.id}>
                            <div
                              onDragOver={e=>{e.preventDefault();}}
                              onDrop={e=>{
                                e.stopPropagation();
                                if(layerDragRef.current){
                                  const from=layerDragRef.current.from;
                                  const moving=elements[from];
                                  if(moving){
                                    setElements(p=>p.map(x=>x.id===moving.id?{...x,layerFolderId:folder.id}:x));
                                  }
                                  layerDragRef.current=null; setLayerDragOver(null);
                                }
                              }}
                              className="group flex items-center gap-1 mx-1.5 px-2 py-1.5 rounded text-[#c8dcf8] hover:bg-[#1677ff]/8">
                              <button onClick={()=>setLayerFolders(p=>p.map(f=>f.id===folder.id?{...f,collapsed:!f.collapsed}:f))} className="text-[#4a6a96] hover:text-[#c8dcf8]">
                                {folder.collapsed?<ChevronRight className="w-3 h-3"/>:<ChevronDown className="w-3 h-3"/>}
                              </button>
                              <Folder className="w-3 h-3 text-[#eab308]"/>
                              {renamingFolder===folder.id ? (
                                <input
                                  autoFocus
                                  defaultValue={folder.name}
                                  onBlur={e=>{const v=e.target.value.trim()||'分组';setLayerFolders(p=>p.map(f=>f.id===folder.id?{...f,name:v}:f));setRenamingFolder(null);}}
                                  onKeyDown={e=>{if(e.key==='Enter')(e.target as HTMLInputElement).blur();if(e.key==='Escape')setRenamingFolder(null);}}
                                  className="flex-1 text-xs bg-[#03142d] border border-[#1677ff] rounded px-1 outline-none text-[#e8f4ff]"/>
                              ) : (
                                <span onDoubleClick={()=>setRenamingFolder(folder.id)} className="flex-1 text-xs truncate">{folder.name}</span>
                              )}
                              <span className="text-[10px] text-[#4a6a96]">{items.length}</span>
                              <button
                                onClick={()=>{
                                  setLayerFolders(p=>p.filter(f=>f.id!==folder.id));
                                  setElements(p=>p.map(x=>x.layerFolderId===folder.id?{...x,layerFolderId:undefined}:x));
                                }}
                                className="opacity-0 group-hover:opacity-100 text-[#4a6a96] hover:text-[#ef4444]">
                                <Trash2 className="w-3 h-3"/>
                              </button>
                            </div>
                            {!folder.collapsed && items.map(({el,idx})=>renderLayer(el,idx,true))}
                          </div>
                        );
                      })}
                      {ungrouped.length>0 && layerFolders.length>0 && (
                        <div
                          onDragOver={e=>{e.preventDefault();}}
                          onDrop={e=>{
                            e.stopPropagation();
                            if(layerDragRef.current){
                              const from=layerDragRef.current.from;
                              const moving=elements[from];
                              if(moving){
                                setElements(p=>p.map(x=>x.id===moving.id?{...x,layerFolderId:undefined}:x));
                              }
                              layerDragRef.current=null;
                            }
                          }}
                          className="mx-1.5 mt-1 px-2 py-1 text-[10px] text-[#4a6a96]">未分组</div>
                      )}
                      {ungrouped.map(({el,idx})=>renderLayer(el,idx,false))}
                    </>
                  );
                })()}
                {filteredLayers.length === 0 && layerFolders.length > 0 && (
                  <div className="px-3 py-6 text-xs text-[#4a6a96] text-center">无匹配图层</div>
                )}
              </div>
            </>
          )}

          {/* LAYOUT */}
          {leftTab === 'layout' && (
            <LayoutPanel
              onToast={showToast}
              onDragStart={(e, m) => onSidebarDragStart(e, {
                type: 'layout',
                name: m.name,
                bg: 'transparent',
                layoutMeta: { kind: m.kind, name: m.name, color: m.color, hooks: m.hooks, customId: m.customId },
                defaultW: m.defaultSize.w,
                defaultH: m.defaultSize.h,
              } as any)}
            />
          )}

          {/* MATERIALS */}
          {leftTab === 'materials' && (
            <div className="flex flex-1 overflow-hidden">
              {/* Material sub-nav */}
              <div className="w-[56px] shrink-0 border-r border-[#1a3a6e] py-2">
                {MATERIAL_CATS.map(c => (
                  <button
                    key={c.key}
                    onClick={() => setMaterialCat(c.key)}
                    className={`w-full px-2 py-2 text-xs transition-all
                      ${materialCat === c.key ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
                  >{c.label}</button>
                ))}
              </div>
              {/* Material content grid */}
              <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5">
                <div className="grid grid-cols-2 gap-2">
                  {materialItems.map(item => (
                    <div key={item.id} className="flex flex-col gap-0.5">
                      <div className="text-[9px] text-[#8ba8c8] truncate text-center px-0.5">{item.name}</div>
                      <div
                        draggable
                        onDragStart={(e) => onSidebarDragStart(e, { type: materialCat === 'button' ? 'shape' : materialCat === 'title' ? 'text' : materialCat === 'subtitle' ? 'text' : materialCat === 'bg' ? 'shape' : 'border', name: item.name, bg: 'linear-gradient(135deg,#1677ff44,#0ea5e944)' })}
                        className="aspect-[4/3] rounded border border-[#1a3a6e] bg-gradient-to-br from-[#0a1f3e] to-[#1a3a6e]/50 flex items-center justify-center cursor-grab hover:border-[#1677ff] hover:shadow-md hover:shadow-[#1677ff]/20 transition-all overflow-hidden"
                      >
                        <SidebarMaterialThumb cat={materialCat} idx={item.id} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* COMPONENTS */}
          {leftTab === 'components' && (
            <div className="flex flex-1 overflow-hidden">
              {/* Component category icons */}
              <div className="w-[52px] shrink-0 border-r border-[#1a3a6e] py-2 flex flex-col items-center gap-1">
                {COMPONENT_CATS.map(c => {
                  const Icon = c.icon;
                  const active = componentCat === c.key;
                  return (
                    <button
                      key={c.key}
                      onClick={() => { setComponentCat(c.key); setCompLibFilter('全部'); }}
                      className={`w-11 h-12 flex flex-col items-center justify-center gap-0.5 rounded-md transition-all
                        ${active ? 'bg-[#1677ff]/15 text-[#4a9eff]' : 'text-[#8ba8c8] hover:bg-[#1677ff]/8 hover:text-[#c8dcf8]'}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="text-[9px]">{c.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Component content */}
              <div className="flex flex-1 overflow-hidden">

                {componentCat === 'chart' && (
                  <>
                    <div className="w-[64px] shrink-0 border-r border-[#1a3a6e] py-2 overflow-y-auto scrollbar-thin">
                      {CHART_SUB.map(s => (
                        <button
                          key={s}
                          onClick={() => setChartSub(s)}
                          className={`w-full px-1 py-1.5 text-[10px] text-center transition-all
                            ${chartSub === s ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
                        >{s}</button>
                      ))}
                    </div>
                    <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        {activeChartItems.map((c, i) => (
                          <div key={i} className="flex flex-col gap-0.5">
                            <div className="text-[9px] text-[#8ba8c8] truncate text-center">{c.name}</div>
                            <div
                              draggable
                              onDragStart={(e) => onSidebarDragStart(e, { type: 'chart', name: c.name })}
                              className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center cursor-grab hover:border-[#1677ff] transition-all"
                            >
                              <ChartSidebarThumb name={c.name} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {componentCat === 'menu' && (
                  <div className="flex-1 flex flex-col overflow-hidden">
                    {/* Library filter */}
                    <div className="px-2 pt-2 pb-1 flex flex-wrap gap-1 border-b border-[#1a3a6e] shrink-0">
                      {COMP_LIBS.map(lib => (
                        <button
                          key={lib.key}
                          onClick={() => setCompLibFilter(lib.key as any)}
                          className={`px-1.5 py-0.5 rounded text-[9px] border transition-all
                            ${compLibFilter === lib.key
                              ? 'text-white border-transparent'
                              : 'text-[#8ba8c8] border-[#1a3a6e] hover:border-[#2a5aae]'}`}
                          style={compLibFilter === lib.key && lib.color ? { backgroundColor: lib.color, borderColor: lib.color } : compLibFilter === lib.key ? { backgroundColor: '#1a3a6e' } : {}}
                        >{lib.key}</button>
                      ))}
                    </div>
                    <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      {['顶部菜单', '侧边菜单', '面包屑', '步骤条', '标签页', '抽屉菜单'].map((label, i) => (
                        <div key={i} className="flex flex-col gap-0.5">
                          <div className="text-[9px] text-[#8ba8c8] truncate text-center">{label}</div>
                          <div
                            draggable
                            onDragStart={(e) => onSidebarDragStart(e, { type: 'tabs', name: label })}
                            className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center cursor-grab hover:border-[#1677ff] transition-all"
                          >
                            <MenuIcon className="w-4 h-4 text-[#4a9eff]" />
                          </div>
                        </div>
                      ))}
                    </div>
                    </div>
                  </div>
                )}

                {componentCat === 'other' && (
                  <div className="flex-1 flex flex-col overflow-hidden">
                    {/* Library filter */}
                    <div className="px-2 pt-2 pb-1 flex flex-wrap gap-1 border-b border-[#1a3a6e] shrink-0">
                      {COMP_LIBS.map(lib => (
                        <button
                          key={lib.key}
                          onClick={() => setCompLibFilter(lib.key as any)}
                          className={`px-1.5 py-0.5 rounded text-[9px] border transition-all
                            ${compLibFilter === lib.key
                              ? 'text-white border-transparent'
                              : 'text-[#8ba8c8] border-[#1a3a6e] hover:border-[#2a5aae]'}`}
                          style={compLibFilter === lib.key && lib.color ? { backgroundColor: lib.color, borderColor: lib.color } : compLibFilter === lib.key ? { backgroundColor: '#1a3a6e' } : {}}
                        >{lib.key}</button>
                      ))}
                    </div>
                    <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      {['分隔线', '空白占位', '时间显示', '天气', '二维码', '水印'].map((label, i) => (
                        <div key={i} className="flex flex-col gap-0.5">
                          <div className="text-[9px] text-[#8ba8c8] truncate text-center">{label}</div>
                          <div
                            draggable
                            onDragStart={(e) => onSidebarDragStart(e, { type: 'custom', name: label })}
                            className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center cursor-grab hover:border-[#1677ff] transition-all"
                          >
                            <MoreHorizontal className="w-4 h-4 text-[#4a9eff]" />
                          </div>
                        </div>
                      ))}
                    </div>
                    </div>
                  </div>
                )}

                {/* INFO */}
                {componentCat === 'info' && (
                  <>
                    <div className="w-[44px] shrink-0 border-r border-[#1a3a6e] py-2 overflow-y-auto scrollbar-thin">
                      {INFO_SUB.map(s => (
                        <button
                          key={s}
                          onClick={() => setInfoSub(s)}
                          className={`w-full px-1 py-1.5 text-[10px] text-center transition-all
                            ${infoSub === s ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
                        >{s}</button>
                      ))}
                    </div>
                    <div className="flex-1 flex flex-col overflow-hidden">
                      {/* Library filter */}
                      <div className="px-1.5 pt-1.5 pb-1 flex flex-wrap gap-1 border-b border-[#1a3a6e] shrink-0">
                        {COMP_LIBS.map(lib => (
                          <button
                            key={lib.key}
                            onClick={() => setCompLibFilter(lib.key as any)}
                            className={`px-1.5 py-0.5 rounded text-[9px] border transition-all
                              ${compLibFilter === lib.key
                                ? 'text-white border-transparent'
                                : 'text-[#8ba8c8] border-[#1a3a6e] hover:border-[#2a5aae]'}`}
                            style={compLibFilter === lib.key && lib.color ? { backgroundColor: lib.color, borderColor: lib.color } : compLibFilter === lib.key ? { backgroundColor: '#1a3a6e' } : {}}
                          >{lib.key}</button>
                        ))}
                      </div>
                      <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        {(infoSub === '全部'
                          ? Object.values(INFO_ITEMS).flat()
                          : INFO_ITEMS[infoSub] || []
                        ).map((label, i) => {
                          const isMedia = ['图片', '视频', '监控'].includes(label);
                          const isModal = label === '弹窗控件';
                          const isTab = label === 'Tab标签页';
                          return (
                            <div key={i} className="flex flex-col gap-0.5">
                              <div className="text-[9px] text-[#8ba8c8] truncate text-center">{label}</div>
                              <div
                                draggable
                                onDragStart={(e) => onSidebarDragStart(e, {
                                  type: label === '视频' ? 'video' : label === '监控' ? 'monitor' : isModal ? 'modal' : isTab ? 'tabs' : 'text',
                                  name: label,
                                  bg: isModal ? '#0d2347' : isTab ? '#071629' : undefined,
                                })}
                                onClick={() => isMedia && handleMediaItemClick(label)}
                                className={`aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center cursor-grab hover:border-[#1677ff] transition-all overflow-hidden
                                  ${isMedia ? 'hover:bg-[#1677ff]/10' : ''}
                                  ${isModal ? 'hover:border-[#a855f7]' : ''}
                                  ${isTab ? 'hover:border-[#06b6d4]' : ''}`}
                              >
                                {label === '图片' && <ImageIcon className="w-4 h-4 text-[#4a9eff]" />}
                                {label === '视频' && <Play className="w-4 h-4 text-[#4a9eff]" />}
                                {label === '监控' && <Monitor className="w-4 h-4 text-[#4a9eff]" />}
                                {label === '远程网页' && <Globe className="w-3.5 h-3.5 text-[#4a9eff]" />}
                                {isModal && <ModalPreviewThumb />}
                                {isTab && <TabPreviewThumb />}
                                {!['图片', '视频', '监控', '远程网页', '弹窗控件', 'Tab标签页'].includes(label) && (
                                  <span className="text-[9px] text-[#c8dcf8] px-1 text-center leading-tight">{label.substring(0, 5)}</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      </div>
                    </div>
                  </>
                )}

                {/* ICON */}
                {componentCat === 'icon' && (
                  <>
                    <div className="w-[44px] shrink-0 border-r border-[#1a3a6e] py-2 overflow-y-auto scrollbar-thin">
                      {ICON_LIBS.map(s => (
                        <button
                          key={s}
                          onClick={() => setIconLib(s)}
                          className={`w-full px-1 py-1.5 text-[10px] text-center transition-all
                            ${iconLib === s ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
                        >{s}</button>
                      ))}
                    </div>
                    <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5">
                      <div className="grid grid-cols-3 gap-1">
                        {Array.from({ length: 24 }, (_, i) => (
                          <div key={i} className="flex flex-col gap-0.5">
                            <div className="text-[8px] text-[#8ba8c8] truncate text-center">{iconLib}-{i + 1}</div>
                            <div
                              draggable
                              onDragStart={(e) => onSidebarDragStart(e, { type: 'icon', name: `${iconLib}-icon-${i + 1}` })}
                              className="aspect-square rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center text-[#4a9eff] cursor-grab hover:border-[#1677ff] transition-all"
                            >
                              <Smile className="w-3 h-3" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* IMAGE */}
                {componentCat === 'image' && (
                  <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-2">
                    <label className="block aspect-[4/3] rounded-lg border-2 border-dashed border-[#1a3a6e] hover:border-[#1677ff] flex flex-col items-center justify-center text-xs text-[#8ba8c8] hover:text-[#4a9eff] cursor-pointer transition-all">
                      <Upload className="w-5 h-5 mb-1.5" />
                      <span>点击上传图片</span>
                      <span className="text-[10px] text-[#4a6a96] mt-0.5">支持 jpg / png</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUploadForCanvas} />
                    </label>
                    <label className="block aspect-[4/3] rounded-lg border-2 border-dashed border-[#1a3a6e] hover:border-[#4a9eff] flex flex-col items-center justify-center text-xs text-[#8ba8c8] hover:text-[#4a9eff] cursor-pointer transition-all">
                      <Play className="w-5 h-5 mb-1.5" />
                      <span>点击上传视频</span>
                      <span className="text-[10px] text-[#4a6a96] mt-0.5">支持 mp4 / webm</span>
                      <input type="file" accept="video/*" className="hidden" onChange={handleVideoUploadForCanvas} />
                    </label>
                    <button
                      onClick={() => setMonitorOpen(true)}
                      className="w-full aspect-[4/3] rounded-lg border-2 border-dashed border-[#1a3a6e] hover:border-[#06b6d4] flex flex-col items-center justify-center text-xs text-[#8ba8c8] hover:text-[#06b6d4] cursor-pointer transition-all"
                    >
                      <Monitor className="w-5 h-5 mb-1.5" />
                      <span>监控视频嵌入</span>
                      <span className="text-[10px] text-[#4a6a96] mt-0.5">输入流地址</span>
                    </button>
                  </div>
                )}

                {/* legacy TREE */}
                {false && (
                  <div className="flex-1 overflow-y-auto scrollbar-thin p-1.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      {TREE_ITEMS.map((t, i) => (
                        <div key={i} className="flex flex-col gap-0.5">
                          <div className="text-[9px] text-[#8ba8c8] truncate text-center" title={t.desc}>{t.name}</div>
                          <div
                            draggable
                            onDragStart={(e) => onSidebarDragStart(e, { type: 'chart', name: t.name })}
                            className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] p-1 flex items-center justify-center cursor-grab hover:border-[#1677ff] transition-all"
                          >
                            <svg viewBox="0 0 48 36" className="w-full h-full">
                              <line x1="24" y1="6" x2="12" y2="18" stroke="#4a9eff" strokeWidth="1" />
                              <line x1="24" y1="6" x2="36" y2="18" stroke="#4a9eff" strokeWidth="1" />
                              <line x1="12" y1="18" x2="6" y2="30" stroke="#4a9eff" strokeWidth="1" />
                              <line x1="12" y1="18" x2="18" y2="30" stroke="#4a9eff" strokeWidth="1" />
                              <line x1="36" y1="18" x2="30" y2="30" stroke="#4a9eff" strokeWidth="1" />
                              <line x1="36" y1="18" x2="42" y2="30" stroke="#4a9eff" strokeWidth="1" />
                              <circle cx="24" cy="6" r="2.5" fill="#4a9eff" />
                              <circle cx="12" cy="18" r="2" fill="#22d3ee" />
                              <circle cx="36" cy="18" r="2" fill="#22d3ee" />
                              <circle cx="6"  cy="30" r="1.6" fill="#a5e075" />
                              <circle cx="18" cy="30" r="1.6" fill="#a5e075" />
                              <circle cx="30" cy="30" r="1.6" fill="#a5e075" />
                              <circle cx="42" cy="30" r="1.6" fill="#a5e075" />
                            </svg>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* legacy FAV */}
                {false && (
                  <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
                    <div className="text-xs text-[#4a6a96] mb-2">收藏分类</div>
                    {['图表', '信息', '图标', '图片'].map(cat => (
                      <div key={cat} className="mb-3">
                        <div className="text-[11px] text-[#8ba8c8] mb-1.5">{cat}</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Array.from({ length: 2 }, (_, i) => (
                            <div key={i} className="flex flex-col gap-0.5">
                              <div className="text-[9px] text-[#8ba8c8] truncate text-center">{cat}{i + 1}</div>
                              <div className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center">
                                <Star className="w-3 h-3 text-[#faad14]" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TEMPLATES */}
          {leftTab === 'templates' && (
            <>
              <div className="p-3 border-b border-[#1a3a6e]">
                <div className="text-xs text-[#4a6a96] tracking-wider">风格模版</div>
                <div className="text-[10px] text-[#4a6a96] mt-1">双击或拖拽至画布</div>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
                <div className="grid grid-cols-2 gap-2">
                  {TEMPLATE_THUMBS.map(t => (
                    <div key={t.id} className="flex flex-col gap-1">
                      <div
                        draggable
                        onDragStart={(e) => onSidebarDragStart(e, { type: 'template', name: t.name, bg: t.bg, preview: t.accent })}
                        onDoubleClick={() => {
                          const snapshot = TEMPLATE_SNAPSHOTS[t.id];
                          if (snapshot && snapshot.length > 0) {
                            const ts = Date.now();
                            const groupId = `tpl-grp-${ts}`;
                            const newEls: CanvasElement[] = snapshot.map((el, idx) => ({
                              ...el,
                              id: `e${ts}-${idx}`,
                              groupId: el.name === '背景底色' || el.name.includes('背景') ? undefined : groupId,
                            }));
                            setElements(newEls);
                            setSelectedId(null);
                            setSelectedIds([]);
                            showToast(`已应用模版：${t.name}（共 ${newEls.length} 个元素）`, 'success');
                          } else {
                            const newEl: CanvasElement = {
                              id: `e${Date.now()}`, name: t.name, type: 'template',
                              x: 80, y: 80, w: 600, h: 360, locked: false, visible: true,
                              bg: t.bg, preview: t.accent, rotation: 0,
                            };
                            updateElements(prev => [...prev, newEl]);
                            setSelectedId(newEl.id); setSelectedIds([newEl.id]);
                            showToast(`已应用模版：${t.name}`, 'success');
                          }
                        }}
                        className="aspect-[4/3] rounded border border-[#1a3a6e] cursor-grab hover:border-[#1677ff] hover:shadow-md hover:shadow-[#1677ff]/20 transition-all relative overflow-hidden"
                        style={{ background: t.bg }}
                      >
                        <div className="absolute inset-2 flex flex-col gap-1">
                          <div className="h-2 rounded-sm" style={{ background: `${t.accent}66` }} />
                          <div className="flex-1 grid grid-cols-2 gap-1">
                            <div className="rounded-sm border" style={{ borderColor: `${t.accent}55` }} />
                            <div className="rounded-sm border" style={{ borderColor: `${t.accent}55` }} />
                          </div>
                          <div className="h-3 rounded-sm border" style={{ borderColor: `${t.accent}55` }} />
                        </div>
                      </div>
                      <div className="text-[10px] text-[#c8dcf8] truncate text-center">{t.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </aside>

        {/* ── Canvas Area ─────────────────────────────────── */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#071629]">
          <div className="flex flex-1 overflow-hidden">
            {/* Scrollable canvas viewport */}
            <div
              className="flex-1 overflow-auto scrollbar-thin relative"
              onClick={() => { setSelectedId(null); setSelectedIds([]); }}
            >
              <div className="min-w-full min-h-full flex items-start justify-start p-12">
                <div
                  ref={canvasRef}
                  className="relative shadow-2xl"
                  onDrop={onCanvasDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => {
                    if (e.target !== e.currentTarget && !(e.target as HTMLElement).classList.contains('canvas-bg-layer')) return;
                    const rect = canvasRef.current!.getBoundingClientRect();
                    const scale = zoom / 100;
                    const sx = (e.clientX - rect.left) / scale;
                    const sy = (e.clientY - rect.top) / scale;
                    setMarquee({ x0: sx, y0: sy, x1: sx, y1: sy });
                    setSelectedId(null); setSelectedIds([]);
                    const move = (ev: MouseEvent) => {
                      const r = canvasRef.current!.getBoundingClientRect();
                      const x = (ev.clientX - r.left) / (zoom/100);
                      const y = (ev.clientY - r.top) / (zoom/100);
                      setMarquee(m => m ? { ...m, x1: x, y1: y } : null);
                    };
                    const up = () => {
                      window.removeEventListener('mousemove', move);
                      window.removeEventListener('mouseup', up);
                      setMarquee(curr => {
                        if (curr) {
                          const x = Math.min(curr.x0, curr.x1), y = Math.min(curr.y0, curr.y1);
                          const w = Math.abs(curr.x1-curr.x0), h = Math.abs(curr.y1-curr.y0);
                          if (w > 4 && h > 4) {
                            const ids = elements
                              .filter(el => el.visible && !el.locked)
                              .filter(el => el.x < x+w && el.x+el.w > x && el.y < y+h && el.y+el.h > y)
                              .map(el => el.id);
                            setSelectedIds(ids);
                            if (ids.length === 1) setSelectedId(ids[0]);
                          }
                        }
                        return null;
                      });
                    };
                    window.addEventListener('mousemove', move);
                    window.addEventListener('mouseup', up);
                  }}
                  style={{ width: canvasW * (zoom / 100), height: canvasH * (zoom / 100) }}
                >
                  <div
                    className="absolute origin-top-left"
                    style={{
                      width: canvasW,
                      height: canvasH,
                      transform: `scale(${zoom / 100})`,
                      background: canvasBgImage ? `url(${canvasBgImage}) center/cover` : canvasBg,
                    }}
                  >
                    {/* Center guide */}
                    <div className="absolute top-0 bottom-0 left-1/2 w-px bg-[#1677ff]/30 pointer-events-none canvas-bg-layer" />
                    {/* Marquee */}
                    {marquee && (
                      <div className="absolute pointer-events-none border border-[#1677ff] bg-[#1677ff]/15"
                        style={{
                          left: Math.min(marquee.x0, marquee.x1),
                          top: Math.min(marquee.y0, marquee.y1),
                          width: Math.abs(marquee.x1-marquee.x0),
                          height: Math.abs(marquee.y1-marquee.y0),
                        }}/>
                    )}

                    {elements.filter(el => el.visible).map(el => {
                      const isSel = el.id === selectedId;
                      const isMultiSel = selectedIds.includes(el.id) && !isSel;
                      return (
                        <div
                          key={el.id}
                          onMouseDown={(e) => onElementMouseDown(e, el)}
                          onContextMenu={(e) => onElContextMenu(e, el.id)}
                          onClick={(e) => e.stopPropagation()}
                          onDoubleClick={(e) => {
                            if (el.type === 'text') {
                              e.stopPropagation();
                              setEditingTextId(el.id);
                            }
                          }}
                          className={`absolute ${el.locked ? 'cursor-not-allowed' : 'cursor-move'}`}
                          style={{
                            left: el.x, top: el.y, width: el.w, height: el.h,
                            background: el.bg,
                            transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                            transformOrigin: 'center center',
                            outline: isSel
                              ? '2px solid #1677ff'
                              : isMultiSel
                                ? '2px solid #06b6d4'
                                : el.groupId
                                  ? '1px dashed rgba(168,85,247,0.4)'
                                  : '1px dashed rgba(74,158,255,0.15)',
                          }}
                        >
                          {/* Element content */}
                          {el.type === 'chart' && (
                            <CanvasChartViz name={el.name} />
                          )}
                          {el.type === 'custom' && (
                            <CustomElementRender el={el} />
                          )}
                          {el.type === 'layout' && el.layoutMeta && (
                            <div className="w-full h-full relative" style={{ border: `1px dashed ${el.layoutMeta.color}88`, borderRadius: 4 }}>
                              <div className="absolute -top-px left-2 px-1.5 py-px text-[10px] rounded-b" style={{ background: el.layoutMeta.color, color: '#fff' }}>
                                {el.layoutMeta.name}
                              </div>
                              <div className="absolute inset-3 flex items-center justify-center pointer-events-none">
                                <LayoutThumb kind={el.layoutMeta.kind as any} color={el.layoutMeta.color} />
                              </div>
                              {el.layoutMeta.hooks && el.layoutMeta.hooks.length > 0 && (
                                <div className="absolute bottom-1 right-2 flex flex-wrap gap-1 max-w-[60%] justify-end">
                                  {el.layoutMeta.hooks.slice(0, 3).map((h: string) => (
                                    <span key={h} className="text-[9px] px-1 rounded" style={{ background: `${el.layoutMeta!.color}33`, color: el.layoutMeta!.color }}>{h}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                          {el.type === 'text' && (
                            editingTextId === el.id ? (
                              <textarea
                                autoFocus
                                value={elementTexts[el.id] ?? el.name}
                                onChange={(e) => setElementTexts(p => ({ ...p, [el.id]: e.target.value }))}
                                onBlur={() => setEditingTextId(null)}
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
                                    e.preventDefault();
                                    setEditingTextId(null);
                                  }
                                }}
                                className="w-full h-full bg-transparent text-2xl text-[#4a9eff] text-center outline-none border border-dashed border-[#1677ff] resize-none"
                                style={{ fontWeight: 700 }}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-2xl text-[#4a9eff]" style={{ fontWeight: 700 }}>
                                {elementTexts[el.id] ?? el.name}
                              </div>
                            )
                          )}
                          {el.type === 'border' && (
                            <div className="w-full h-full border-2 border-[#4a9eff]/50 rounded" />
                          )}
                          {el.type === 'icon' && (
                            <div className="w-full h-full flex items-center justify-center text-[#4a9eff]">
                              <Smile className="w-1/2 h-1/2" />
                            </div>
                          )}
                          {el.type === 'image' && el.preview && (
                            <ImageWithFallback src={el.preview} alt={el.name} className="w-full h-full object-cover" />
                          )}
                          {el.type === 'video' && el.preview && (
                            <video src={el.preview} className="w-full h-full object-cover" controls={false} autoPlay loop muted />
                          )}
                          {el.type === 'monitor' && (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-black relative">
                              <Monitor className="w-12 h-12 text-[#4a9eff] mb-2" />
                              <div className="text-xs text-[#8ba8c8] truncate max-w-[90%]">{el.preview || '监控流'}</div>
                              <div className="absolute top-1 left-1 text-[9px] text-[#22c55e] flex items-center gap-1">
                                <div className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
                                LIVE
                              </div>
                            </div>
                          )}

                          {el.type === 'template' && (
                            <div className="w-full h-full p-3 flex flex-col gap-2" style={{ background: el.bg }}>
                              <div className="h-6 rounded-sm" style={{ background: `${el.preview}66` }} />
                              <div className="flex-1 grid grid-cols-3 gap-2">
                                <div className="rounded-sm border" style={{ borderColor: `${el.preview}66` }} />
                                <div className="rounded-sm border" style={{ borderColor: `${el.preview}66` }} />
                                <div className="rounded-sm border" style={{ borderColor: `${el.preview}66` }} />
                              </div>
                              <div className="text-[10px]" style={{ color: el.preview }}>{el.name}</div>
                            </div>
                          )}

                          {el.type === 'modal' && (
                            <CanvasModalElement name={el.name} />
                          )}

                          {el.type === 'tabs' && (
                            <CanvasTabsElement name={el.name} />
                          )}

                          {/* Selection handles */}
                          {isSel && !el.locked && (
                            <>
                              {RESIZE_HANDLES.map(({ h, style }) => (
                                <div
                                  key={h}
                                  className="absolute w-2.5 h-2.5 bg-white border-2 border-[#1677ff] rounded-sm z-10"
                                  style={style as React.CSSProperties}
                                  onMouseDown={(e) => onResizeHandleMouseDown(e, el, h)}
                                />
                              ))}
                              {/* Rotation handle */}
                              <div
                                className="absolute z-10 w-6 h-6 rounded-full bg-[#1677ff] flex items-center justify-center cursor-grab text-white shadow-lg"
                                style={{ top: -34, left: '50%', transform: 'translateX(-50%)' }}
                                onMouseDown={(e) => onRotateHandleMouseDown(e, el)}
                                title="拖动旋转"
                              >
                                <RotateCw className="w-3 h-3" />
                              </div>
                              <div
                                className="absolute pointer-events-none"
                                style={{ top: -10, left: '50%', width: 1, height: 10, background: '#1677ff', transform: 'translateX(-50%)' }}
                              />
                            </>
                          )}
                          {/* Multi-select indicator */}
                          {isMultiSel && (
                            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#06b6d4] border border-white z-10" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="h-10 shrink-0 flex items-center justify-between px-3 bg-[#0e1d38] border-t border-[#1a3a6e]">
            <div className="flex items-center gap-1">
              {pages.map(p => (
                <button
                  key={p.id}
                  onClick={() => setCurrentPage(p.id)}
                  className={`px-3 h-7 rounded text-xs transition-all
                    ${currentPage === p.id ? 'bg-[#1677ff]/20 text-[#4a9eff]' : 'text-[#8ba8c8] hover:bg-[#1677ff]/10'}`}
                >{p.name}</button>
              ))}
              <button onClick={handleAddPage} className="w-7 h-7 rounded flex items-center justify-center text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all" title="新增页面">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-[#8ba8c8]">
              <span className="text-[10px] text-[#4a6a96]">Alt 键多选</span>
              <button onClick={() => setZoom(z => Math.max(10, z - 5))} className="w-6 h-6 flex items-center justify-center hover:text-[#4a9eff]">
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-10 text-center">{zoom}%</span>
              <button onClick={() => setZoom(z => Math.min(200, z + 5))} className="w-6 h-6 flex items-center justify-center hover:text-[#4a9eff]">
                <Plus className="w-3 h-3" />
              </button>
              <input
                type="range" min={10} max={200} value={zoom}
                onChange={e => setZoom(Number(e.target.value))}
                className="w-28 accent-[#1677ff]"
              />
              <button
                onClick={() => setCanvasLocked(v => !v)}
                className={`w-7 h-7 rounded flex items-center justify-center transition-all
                  ${canvasLocked ? 'text-[#faad14] bg-[#faad14]/10' : 'text-[#8ba8c8] hover:text-[#4a9eff]'}`}
              >
                {canvasLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </main>

        {/* ── Right Panel (collapsible) ─────────────────────── */}
        <div className="relative flex">
          {/* Collapse toggle – floating button on left edge, same as 2D editor */}
          <button
            onClick={() => setRightCollapsed(v => !v)}
            title={rightCollapsed ? '展开面板' : '收起面板'}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 -translate-x-full w-4 h-8 bg-[#0a1830] border border-[#1a3a6e] border-r-0 flex items-center justify-center text-[#4a6a96] hover:text-[#4a9eff] rounded-l transition-all"
          >
            <ChevronRight className={`w-3 h-3 transition-transform duration-200 ${rightCollapsed ? '' : 'rotate-180'}`} />
          </button>

          <aside className={`shrink-0 flex flex-col bg-[#0a1830] border-l border-[#1a3a6e] transition-all duration-200 ${rightCollapsed ? 'w-0 overflow-hidden' : 'w-[280px]'}`}>
            {selected ? (
              <ElementInspector
                el={selected}
                tab={rightTab}
                setTab={setRightTab}
                onUpdate={(patch) => setElements(prev => prev.map(e => e.id === selected.id ? { ...e, ...patch } : e))}
                onAlign={alignElement}
                onDelete={() => deleteElement(selected.id)}
                canvasW={canvasW}
                canvasH={canvasH}
                onOpenScript={(scriptId?: string) => {
                  setEditingScriptId(scriptId ?? null);
                  setScriptModalOpen(true);
                }}
                boundScript={elementScripts[selected.id]}
                scriptItems={scriptItems[selected.id] ?? []}
                onAddScript={(category) => {
                  const list = scriptItems[selected.id] ?? [];
                  const sameCat = list.filter(s => s.category === category);
                  const item: ScriptItem = {
                    id: 'sc_' + Math.random().toString(36).slice(2, 8),
                    name: (category === 'data' ? '数据脚本' : '自定义脚本') + (sameCat.length + 1),
                    category, enabled: true, code: '',
                  };
                  setScriptItems(prev => ({ ...prev, [selected.id]: [...list, item] }));
                  setEditingScriptId(item.id);
                  setScriptModalOpen(true);
                }}
                onUpdateScript={(scriptId, patch) => {
                  setScriptItems(prev => ({
                    ...prev,
                    [selected.id]: (prev[selected.id] ?? []).map(s => s.id === scriptId ? { ...s, ...patch } : s),
                  }));
                }}
                onDeleteScript={(scriptId) => {
                  setScriptItems(prev => ({
                    ...prev,
                    [selected.id]: (prev[selected.id] ?? []).filter(s => s.id !== scriptId),
                  }));
                }}
                elementEventBindings={eventBindings[selected.id] ?? {}}
                onSetElementEventBinding={(evKey, fnName) =>
                  setEventBindings(prev => ({
                    ...prev,
                    [selected.id]: { ...(prev[selected.id] ?? {}), [evKey]: fnName },
                  }))
                }
                allElements={elements.map(e => ({ id: e.id, name: e.name }))}
                allElementScripts={elementScripts}
              />
            ) : (
              <CanvasInspector
                w={canvasW} h={canvasH}
                setW={setCanvasW} setH={setCanvasH}
                bg={canvasBg} setBg={setCanvasBg}
                bgImage={canvasBgImage} setBgImage={setCanvasBgImage}
                onUpload={handleBgUpload}
              />
            )}
          </aside>
        </div>
      </div>
      )}

      {/* Context menu */}
      {contextMenu && (
        <div
          className="fixed z-[400] w-40 rounded-lg shadow-2xl py-1 border border-[#1a3a6e] bg-[#0d2347]"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          {[
            { label: '复制', icon: Copy, action: () => contextMenu.elId && copyElement(contextMenu.elId) },
            { label: '粘贴', icon: ClipboardPaste, action: () => contextMenu.elId && copyElement(contextMenu.elId) },
            { label: '编组', icon: Group, action: handleGroupSelected },
            { label: '解组', icon: Ungroup, action: () => handleUngroupSelected(contextMenu.elId) },
            { label: '置顶', icon: ArrowUpToLine, action: () => showToast('已置顶', 'success') },
            { label: '置底', icon: ArrowDownToLine, action: () => showToast('已置底', 'success') },
            { label: '删除', icon: Trash2, action: () => contextMenu.elId && deleteElement(contextMenu.elId), danger: true },
          ].map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => { item.action(); setContextMenu(null); }}
                className={`flex items-center gap-2.5 w-full px-3 py-1.5 text-xs transition-all
                  ${(item as any).danger ? 'text-[#ff7875] hover:bg-[#a8071a]/20' : 'text-[#c8dcf8] hover:bg-[#1677ff]/15 hover:text-[#4a9eff]'}`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Publish Modal */}
      {publishOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60" onClick={() => setPublishOpen(false)}>
          <div className="w-[480px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>项目发布</span>
              <button onClick={() => setPublishOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 space-y-4">
              <div>
                <div className="text-xs text-[#8ba8c8] mb-1.5">预览地址</div>
                <div className="flex items-center gap-2 px-3 py-2 rounded bg-[#03142d] border border-[#1a3a6e]">
                  <span className="flex-1 text-xs text-[#4a9eff] truncate">{previewURL}</span>
                  <button
                    onClick={() => { navigator.clipboard?.writeText(previewURL); showToast('地址已复制', 'success'); }}
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#4a9eff] hover:bg-[#1677ff]/15"
                  >
                    <Copy className="w-3 h-3" /> 复制
                  </button>
                </div>
              </div>
              <div className="text-xs text-[#8ba8c8]">发布后，您可通过上方地址访问项目最新版本。</div>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setPublishOpen(false)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff] hover:border-[#2a4a7e]">取消</button>
              <button
                onClick={() => { navigator.clipboard?.writeText(previewURL); showToast('地址已复制', 'success'); }}
                className="px-4 h-8 rounded text-sm text-[#4a9eff] border border-[#1677ff]/40 bg-[#1677ff]/10 hover:bg-[#1677ff]/20"
              >复制地址</button>
              <button
                onClick={() => { setPublishOpen(false); showToast('项目已发布', 'success'); }}
                className="px-4 h-8 rounded text-sm text-white bg-[#1677ff] hover:bg-[#0958d9]"
              >确认发布</button>
            </div>
          </div>
        </div>
      )}

      {/* Save Modal */}
      {saveOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60" onClick={() => setSaveOpen(false)}>
          <div className="w-[440px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>保存项目</span>
              <button onClick={() => setSaveOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 space-y-3">
              <button
                onClick={() => { setSaveOpen(false); showToast('项目已保存', 'success'); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-[#1677ff]/40 bg-[#1677ff]/10 hover:bg-[#1677ff]/20 transition-all text-left"
              >
                <Save className="w-4 h-4 text-[#4a9eff] shrink-0" />
                <div className="flex-1">
                  <div className="text-sm text-[#e8f4ff]">单纯保存</div>
                  <div className="text-[11px] text-[#8ba8c8] mt-0.5">将当前进度保存到项目</div>
                </div>
              </button>
              <div>
                <button
                  onClick={() => {
                    if (!saveAsTplName.trim()) { showToast('请输入模版名称', 'error'); return; }
                    setSaveOpen(false);
                    showToast(`已保存为模版：${saveAsTplName}`, 'success');
                    setSaveAsTplName('');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-[#1a3a6e] hover:border-[#06b6d4] hover:bg-[#06b6d4]/5 transition-all text-left"
                >
                  <FileBox className="w-4 h-4 text-[#06b6d4] shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm text-[#e8f4ff]">保存为模版</div>
                    <div className="text-[11px] text-[#8ba8c8] mt-0.5">将当前页面存入模版库</div>
                  </div>
                </button>
                <input
                  value={saveAsTplName}
                  onChange={e => setSaveAsTplName(e.target.value)}
                  placeholder="模版名称（保存为模版时填写）"
                  className="w-full mt-2 px-3 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none focus:border-[#06b6d4]"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setSaveOpen(false)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
            </div>
          </div>
        </div>
      )}

      {/* Monitor Embed Dialog */}
      {monitorOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60" onClick={() => setMonitorOpen(false)}>
          <div className="w-[420px] rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a3a6e]">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-[#4a9eff]" />
                <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>监控视频嵌入</span>
              </div>
              <button onClick={() => setMonitorOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-5 py-5 space-y-3">
              <div className="text-xs text-[#8ba8c8]">输入视频流地址（HLS / RTSP / M3U8 / iframe 地址）</div>
              <div className="flex items-center gap-2 px-3 py-2 rounded bg-[#03142d] border border-[#1a3a6e] focus-within:border-[#1677ff]">
                <Link className="w-3.5 h-3.5 text-[#4a6a96] shrink-0" />
                <input
                  autoFocus
                  value={monitorInputUrl}
                  onChange={e => setMonitorInputUrl(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleMonitorEmbed()}
                  placeholder="https://example.com/stream.m3u8"
                  className="flex-1 text-xs bg-transparent text-[#e8f4ff] placeholder:text-[#4a6a96] outline-none"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#1a3a6e]">
              <button onClick={() => setMonitorOpen(false)} className="px-4 h-8 rounded text-sm text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
              <button onClick={handleMonitorEmbed} className="px-4 h-8 rounded text-sm text-white bg-[#1677ff] hover:bg-[#0958d9]">
                确认嵌入
              </button>
            </div>
          </div>
        </div>
      )}

      <ScriptEditorModal
        open={scriptModalOpen}
        onClose={() => { setScriptModalOpen(false); setEditingScriptId(null); }}
        elementName={selected?.name}
        initialCode={
          editingScriptId && selectedId
            ? (scriptItems[selectedId] ?? []).find(s => s.id === editingScriptId)?.code
            : (selectedId ? elementScripts[selectedId] : undefined)
        }
        onSave={(code) => {
          if (!selectedId) return;
          if (editingScriptId) {
            setScriptItems(prev => ({
              ...prev,
              [selectedId]: (prev[selectedId] ?? []).map(s => s.id === editingScriptId ? { ...s, code } : s),
            }));
          } else {
            setElementScripts(prev => ({ ...prev, [selectedId]: code }));
          }
          showToast('脚本已保存', 'success');
        }}
      />
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Layer Row
// ──────────────────────────────────────────────────────────────
function LayerRow({
  el, selected, isDragOver, onSelect, onToggleLock, onToggleVisible, onRename,
  onDragStart, onDragOver, onDrop, onDragEnd,
}: {
  el: CanvasElement; selected: boolean; isDragOver: boolean;
  onSelect: () => void; onToggleLock: () => void; onToggleVisible: () => void;
  onRename: (n: string) => void;
  onDragStart: () => void; onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void; onDragEnd: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(el.name);

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onClick={onSelect}
      className={`group flex items-center gap-1.5 mx-1.5 px-2 py-1.5 rounded text-xs cursor-pointer transition-all
        ${selected ? 'bg-[#1677ff]/20 text-[#4a9eff]' : 'text-[#c8dcf8] hover:bg-[#1677ff]/8'}
        ${isDragOver ? 'border-t border-[#1677ff]' : ''}`}
    >
      <div className="w-3 flex items-center justify-center text-[#4a6a96]">
        <MousePointer2 className="w-2.5 h-2.5" />
      </div>
      {editing ? (
        <input
          autoFocus
          value={val}
          onChange={e => setVal(e.target.value)}
          onBlur={() => { onRename(val); setEditing(false); }}
          onKeyDown={e => e.key === 'Enter' && (onRename(val), setEditing(false))}
          className="flex-1 px-1 bg-[#03142d] border border-[#1677ff] rounded text-xs outline-none"
        />
      ) : (
        <span className="flex-1 truncate" onDoubleClick={(e) => { e.stopPropagation(); setEditing(true); }}>{el.name}</span>
      )}
      <button onClick={(e) => { e.stopPropagation(); onToggleLock(); }} className="opacity-60 hover:opacity-100 hover:text-[#4a9eff]">
        {el.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
      </button>
      <button onClick={(e) => { e.stopPropagation(); onToggleVisible(); }} className="opacity-60 hover:opacity-100 hover:text-[#4a9eff]">
        {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Canvas Inspector (no element selected)
// ─────────���────────────────────────────────────────────────────
type FitMode = 'contain' | 'fill-x' | 'fill-y' | 'fill';

const FIT_MODES: { key: FitMode; icon: React.ReactNode; label: string }[] = [
  { key: 'contain', icon: <Proportions className="w-4 h-4" />, label: '自适应比例展示' },
  { key: 'fill-x', icon: <ArrowLeftRight className="w-4 h-4" />, label: 'X轴铺满，Y轴自适应滚动' },
  { key: 'fill-y', icon: <ArrowUpDown className="w-4 h-4" />, label: 'Y轴铺满，X轴自适应滚动' },
  { key: 'fill', icon: <Maximize className="w-4 h-4" />, label: '填充所有视图' },
];

function CanvasInspector({
  w, h, setW, setH, bg, setBg, bgImage, setBgImage, onUpload,
}: {
  w: number; h: number; setW: (n: number) => void; setH: (n: number) => void;
  bg: string; setBg: (c: string) => void;
  bgImage: string | null; setBgImage: (s: string | null) => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const [fitMode, setFitMode] = useState<FitMode>('contain');

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin">
      {/* Dimensions */}
      <div className="p-4 border-b border-[#1a3a6e]">
        <div className="text-xs text-[#4a6a96] mb-3 tracking-wider">页面画布尺寸</div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="宽度">
            <input type="number" value={w} onChange={e => setW(Number(e.target.value))}
              className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
          </Field>
          <Field label="高度">
            <input type="number" value={h} onChange={e => setH(Number(e.target.value))}
              className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
          </Field>
        </div>
      </div>

      {/* Background */}
      <div className="p-4">
        <div className="text-xs text-[#4a6a96] mb-3 tracking-wider">背景设置</div>
        <div className="flex items-center gap-2 mb-3">
          <input
            type="color"
            value={bg.startsWith('#') ? bg : '#232324'}
            onChange={e => { setBg(e.target.value); setBgImage(null); }}
            className="w-8 h-8 rounded border border-[#1a3a6e] bg-transparent cursor-pointer"
          />
          <input
            value={bg}
            onChange={e => setBg(e.target.value)}
            className="flex-1 px-2 h-8 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none"
          />
        </div>

        {/* Upload background image */}
        <label className="block mb-2">
          <input type="file" accept="image/*" className="hidden" onChange={onUpload} />
          <div className="px-3 py-2.5 rounded text-xs text-center text-[#4a9eff] bg-[#1677ff]/10 border border-dashed border-[#1677ff]/40 hover:bg-[#1677ff]/20 cursor-pointer transition-all flex items-center justify-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            点击上传背景图片
          </div>
        </label>

        {/* Preview of current bg image */}
        {bgImage && (
          <div className="relative rounded overflow-hidden border border-[#1a3a6e] mb-2">
            <ImageWithFallback src={bgImage} alt="背景" className="w-full h-20 object-cover" />
            <button
              onClick={() => setBgImage(null)}
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#a8071a]/80 flex items-center justify-center hover:bg-[#a8071a] transition-all"
            >
              <X className="w-3 h-3 text-white" />
            </button>
            <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/50 text-[9px] text-[#8ba8c8]">当前背景图片</div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => setBgImage(null)}
            className="flex-1 h-7 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#ff4d4f] hover:text-[#ff4d4f] transition-all"
          >清除背景</button>
        </div>
      </div>

      {/* Fit Mode */}
      <div className="p-4">
        <div className="text-xs text-[#4a6a96] mb-3 tracking-wider">适配方式</div>
        <div className="grid grid-cols-4 gap-1.5">
          {FIT_MODES.map(m => (
            <button
              key={m.key}
              title={m.label}
              onClick={() => setFitMode(m.key)}
              className={`h-9 rounded flex items-center justify-center border transition-all
                ${fitMode === m.key
                  ? 'border-[#1677ff] bg-[#1677ff]/15 text-[#4a9eff]'
                  : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/60 hover:text-[#c8dcf8]'
                }`}
            >
              {m.icon}
            </button>
          ))}
        </div>
        <div className="mt-2 px-1 text-[10px] text-[#4a6a96] text-center leading-tight">
          {FIT_MODES.find(m => m.key === fitMode)?.label}
        </div>
      </div>
    </div>
  );
}

// ────────────���─────────────────────────────────────────────────
// Element Inspector
// ──────────────────────────────────────────────────────────────
function ElementInspector({
  el, tab, setTab, onUpdate, onAlign, onDelete, canvasW, canvasH, onOpenScript, boundScript,
  elementEventBindings, onSetElementEventBinding,
  allElements, allElementScripts,
  scriptItems = [], onAddScript, onUpdateScript, onDeleteScript,
}: {
  el: CanvasElement; tab: RightTab; setTab: (t: RightTab) => void;
  onUpdate: (patch: Partial<CanvasElement>) => void;
  onAlign: (m: 'h-center' | 'v-center' | 'left' | 'right' | 'top' | 'bottom') => void;
  onDelete: () => void;
  canvasW: number; canvasH: number;
  onOpenScript?: (scriptId?: string) => void;
  boundScript?: string;
  elementEventBindings?: Record<string, string>;
  onSetElementEventBinding?: (evKey: string, fnName: string) => void;
  allElements?: Array<{ id: string; name: string }>;
  allElementScripts?: Record<string, string>;
  scriptItems?: ScriptItem[];
  onAddScript?: (category: 'data' | 'custom') => void;
  onUpdateScript?: (id: string, patch: Partial<ScriptItem>) => void;
  onDeleteScript?: (id: string) => void;
}) {
  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex border-b border-[#1a3a6e] shrink-0">
        {([
          { key: 'custom', label: '样式' },
          { key: 'data', label: '数据' },
          { key: 'event', label: '事件' },
          { key: 'script', label: '脚本' },
          { key: 'animation', label: '动画' },
        ] as const).map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 h-10 text-xs transition-all relative
              ${tab === t.key ? 'text-[#4a9eff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
          >
            {t.label}
            {tab === t.key && <div className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#1677ff]" />}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {tab === 'custom' && (
          el.subtype
            ? <SubtypeStylePanel el={el} onUpdate={onUpdate} />
            : <CustomTabContent el={el} onUpdate={onUpdate} onAlign={onAlign} />
        )}
        {tab === 'animation' && <AnimationTabContent />}
        {tab === 'data' && <DataTabContent el={el} />}
        {tab === 'event' && (
          <EventTabContent
            el={el}
            boundScript={boundScript}
            eventBindings={elementEventBindings ?? {}}
            onSetEventBinding={onSetElementEventBinding ?? (() => {})}
            allElements={allElements}
            allElementScripts={allElementScripts}
          />
        )}
        {tab === 'script' && (
          <ScriptTabContent
            scriptItems={scriptItems}
            onOpenScript={onOpenScript}
            onAddScript={onAddScript}
            onUpdateScript={onUpdateScript}
            onDeleteScript={onDeleteScript}
          />
        )}
      </div>
    </div>
  );
}

type SubTab = 'graphic' | 'shape' | 'filter' | 'advanced';

function CustomTabContent({ el, onUpdate, onAlign }: {
  el: CanvasElement;
  onUpdate: (patch: Partial<CanvasElement>) => void;
  onAlign: (m: 'h-center' | 'v-center' | 'left' | 'right' | 'top' | 'bottom') => void;
}) {
  const [sub, setSub] = useState<SubTab>('graphic');
  const nameLen = (el.name || '').length;

  return (
    <div>
      {/* Top fixed section: ID / 名称 / 基础 / 对齐 */}
      <div className="p-3 space-y-3 border-b border-[#1a3a6e]">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0">组件 ID</span>
          <span className="text-[11px] text-[#8ba8c8] truncate">{el.id}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0">名称</span>
          <div className="relative flex-1">
            <input
              value={el.name}
              maxLength={20}
              onChange={e => onUpdate({ name: e.target.value })}
              className="w-full px-2 pr-12 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{nameLen} / 20</span>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0 pt-1">基础</span>
          <div className="flex-1 space-y-1.5">
            <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-1.5 items-center">
              <UnitInput v={el.x} unit="X" on={n => onUpdate({ x: n })} />
              <UnitInput v={el.y} unit="Y" on={n => onUpdate({ y: n })} />
              <button title="水平翻转" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center"><FlipHorizontal2 className="w-3.5 h-3.5" /></button>
              <button title="垂直翻转" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center"><FlipVertical2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-1.5 items-center">
              <UnitInput v={el.w} unit="W" on={n => onUpdate({ w: n })} />
              <UnitInput v={el.h} unit="H" on={n => onUpdate({ h: n })} />
              <UnitInput v={el.rotation || 0} unit="°" on={n => onUpdate({ rotation: n })} wide />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-14 shrink-0">对齐</span>
          <div className="flex-1 grid grid-cols-6 gap-1">
            {[
              { m: 'left' as const, icon: AlignLeft },
              { m: 'h-center' as const, icon: AlignHorizontalJustifyCenter },
              { m: 'right' as const, icon: AlignRight },
              { m: 'top' as const, icon: ArrowUpToLine },
              { m: 'v-center' as const, icon: AlignVerticalJustifyCenter },
              { m: 'bottom' as const, icon: ArrowDownToLine },
            ].map(b => {
              const I = b.icon;
              return (
                <button key={b.m} onClick={() => onAlign(b.m)}
                  className="h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center transition-all">
                  <I className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sub-tab area: vertical nav on left + content */}
      <div className="flex">
        <div className="w-10 shrink-0 border-r border-[#1a3a6e] bg-[#03142d]/50">
          {([
            { k: 'graphic' as const, label: '图形', icon: ImageIcon },
            { k: 'shape' as const, label: '形状', icon: Shapes },
            { k: 'filter' as const, label: '滤镜', icon: Sparkles },
            { k: 'advanced' as const, label: '高级', icon: Settings },
          ]).map(t => {
            const I = t.icon;
            const active = sub === t.k;
            return (
              <button
                key={t.k}
                onClick={() => setSub(t.k)}
                className={`relative w-full py-3 flex flex-col items-center gap-1 transition-all
                  ${active ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
              >
                {active && <div className="absolute left-0 top-2 bottom-2 w-0.5 bg-[#1677ff] rounded-r" />}
                <I className="w-3.5 h-3.5" />
                <span className="text-[10px] [writing-mode:vertical-rl] tracking-widest">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 p-3 min-w-0">
          {sub === 'graphic' && <GraphicSub el={el} onUpdate={onUpdate} />}
          {sub === 'shape' && <ShapeSub el={el} onUpdate={onUpdate} />}
          {sub === 'filter' && <FilterSub />}
          {sub === 'advanced' && <AdvancedSub />}
        </div>
      </div>
    </div>
  );
}

function GraphicSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [borderEnabled, setBorderEnabled] = useState(false);
  const [rippleEnabled, setRippleEnabled] = useState(false);
  const [radius, setRadius] = useState(0);

  if (el.type === 'modal') return <ModalGraphicSub el={el} onUpdate={onUpdate} />;
  if (el.type === 'tabs') return <TabsGraphicSub el={el} onUpdate={onUpdate} />;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1 text-xs text-[#c8dcf8]">
        <span>属性</span>
        <ChevronDown className="w-3 h-3 text-[#4a6a96]" />
      </div>
      <RowField label="路径">
        <input defaultValue="https://goviewpro.tos-cn-beijing.volces.com/charts-icons/icon.svg"
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
      </RowField>
      <RowField label="填充">
        <div>
          <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
            <option>自适应</option><option>填充</option><option>拉伸</option><option>平铺</option>
          </select>
          <div className="text-[10px] text-[#4a6a96] mt-0.5">类型</div>
        </div>
      </RowField>
      <RowField label="边��">
        <div className="flex items-center gap-2">
          <Toggle on={borderEnabled} onChange={setBorderEnabled} />
          <span className="text-[11px] text-[#c8dcf8]">展开圆角</span>
          <div className="ml-auto flex items-center">
            <NumStepper v={radius} on={setRadius} />
          </div>
        </div>
        <div className="text-[10px] text-[#4a6a96] mt-0.5 text-right">圆角</div>
      </RowField>
      <RowField label="波纹">
        <div className="flex items-center gap-2">
          <button className="px-3 h-7 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] hover:border-[#1677ff]">设置波纹</button>
          <span className="text-[11px] text-[#c8dcf8] ml-auto">启用</span>
          <Toggle on={rippleEnabled} onChange={setRippleEnabled} />
        </div>
      </RowField>
      <RowField label="背景">
        <div className="flex items-center gap-2">
          <input type="color" value={el.bg.startsWith('#') ? el.bg : '#0a1f3e'} onChange={e => onUpdate({ bg: e.target.value })} className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={el.bg} onChange={e => onUpdate({ bg: e.target.value })} className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
    </div>
  );
}

// ── Subtype-aware style panel ─────────────────────────────────
type StyleField =
  | { type: 'text'; key: string; label: string; placeholder?: string }
  | { type: 'textarea'; key: string; label: string; placeholder?: string }
  | { type: 'number'; key: string; label: string; unit?: string; min?: number; max?: number; step?: number }
  | { type: 'color'; key: string; label: string }
  | { type: 'select'; key: string; label: string; options: { label: string; value: string }[] }
  | { type: 'switch'; key: string; label: string };

interface StyleGroup { label: string; fields: StyleField[] }

function getStyleGroupsForSubtype(subtype: string): StyleGroup[] {
  const fontGroup: StyleField[] = [
    { type: 'text', key: 'fontFamily', label: '字体', placeholder: '默认' },
    { type: 'number', key: 'fontSize', label: '字号', unit: 'px' },
    { type: 'select', key: 'fontWeight', label: '字重', options: [
      { label: '常规', value: '400' }, { label: '中等', value: '500' },
      { label: '加粗', value: '700' },
    ]},
    { type: 'color', key: 'color', label: '颜色' },
    { type: 'select', key: 'textAlign', label: '对齐', options: [
      { label: '左', value: 'left' }, { label: '中', value: 'center' }, { label: '右', value: 'right' },
    ]},
    { type: 'number', key: 'lineHeight', label: '行高', unit: 'px' },
    { type: 'number', key: 'letterSpacing', label: '字间距', unit: 'px' },
    { type: 'text', key: 'textShadow', label: '阴影', placeholder: '0 0 4px #000' },
  ];
  const bgGroup: StyleField[] = [
    { type: 'color', key: 'backgroundColor', label: '背景色' },
  ];
  const borderGroup: StyleField[] = [
    { type: 'number', key: 'borderWidth', label: '边框粗细', unit: 'px' },
    { type: 'color', key: 'borderColor', label: '边框颜色' },
    { type: 'number', key: 'borderRadius', label: '圆角', unit: 'px' },
  ];
  const sizeGroup: StyleField[] = [
    { type: 'number', key: 'width', label: '宽度', unit: 'px' },
    { type: 'number', key: 'height', label: '高度', unit: 'px' },
    { type: 'number', key: 'paddingX', label: '横向内边距', unit: 'px' },
    { type: 'number', key: 'paddingY', label: '纵向内边距', unit: 'px' },
  ];

  switch (subtype) {
    case 'plain-text':
      return [
        { label: '内容', fields: [{ type: 'textarea', key: 'content', label: '文字内容' }] },
        { label: '文字', fields: fontGroup },
      ];
    case 'gradient-text':
      return [
        { label: '内容', fields: [{ type: 'textarea', key: 'content', label: '文字内容' }] },
        { label: '文字', fields: fontGroup },
        { label: '渐变', fields: [
          { type: 'number', key: 'gradientAngle', label: '角度', unit: '°', min: 0, max: 360 },
          { type: 'color', key: 'gradientFrom', label: '起始色' },
          { type: 'color', key: 'gradientTo', label: '结束色' },
        ]},
      ];
    case 'marquee-text':
      return [
        { label: '内容', fields: [{ type: 'textarea', key: 'content', label: '文字内容' }] },
        { label: '文字', fields: fontGroup },
        { label: '滚动', fields: [
          { type: 'select', key: 'marqueeDir', label: '方向', options: [
            { label: '从右到左', value: 'rtl' }, { label: '从左到右', value: 'ltr' },
          ]},
          { type: 'number', key: 'marqueeSpeed', label: '速度', unit: 'px/s' },
          { type: 'switch', key: 'marqueeLoop', label: '循环' },
          { type: 'number', key: 'marqueeInterval', label: '间隔', unit: 'ms' },
        ]},
      ];
    case 'info-combo':
      return [
        { label: '布局', fields: [
          { type: 'select', key: 'comboLayout', label: '布局', options: [
            { label: '上下', value: 'vertical' }, { label: '左右', value: 'horizontal' },
          ]},
          { type: 'text', key: 'comboIcon', label: '图标' },
        ]},
        { label: '标题', fields: fontGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'carousel-list':
      return [
        { label: '数据', fields: [{ type: 'textarea', key: 'listData', label: '数据 (JSON)' }] },
        { label: '项样式', fields: [...fontGroup, ...bgGroup] },
        { label: '滚动', fields: [
          { type: 'select', key: 'carouselDir', label: '方向', options: [
            { label: '上', value: 'up' }, { label: '下', value: 'down' },
            { label: '左', value: 'left' }, { label: '右', value: 'right' },
          ]},
          { type: 'number', key: 'carouselSpeed', label: '速度', unit: 'px/s' },
          { type: 'number', key: 'visibleCount', label: '可见行数' },
          { type: 'switch', key: 'showIndicator', label: '指示器' },
        ]},
      ];
    case 'basic-list':
      return [
        { label: '数据', fields: [{ type: 'textarea', key: 'listData', label: '数据 (JSON)' }] },
        { label: '项样式', fields: [...fontGroup, ...bgGroup] },
        { label: '其他', fields: [
          { type: 'switch', key: 'showDivider', label: '分隔线' },
          { type: 'switch', key: 'showIndex', label: '显示序号' },
          { type: 'switch', key: 'scrollable', label: '可滚动' },
        ]},
      ];
    case 'input-text': case 'input-number': case 'input-date':
    case 'input-time': case 'input-daterange':
      return [
        { label: '基础', fields: [
          { type: 'text', key: 'placeholder', label: '占位符' },
          { type: 'text', key: 'defaultValue', label: '默认值' },
          { type: 'switch', key: 'disabled', label: '禁用' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'select-dropdown': case 'select-radio': case 'select-checkbox':
    case 'select-switch':
      return [
        { label: '选项', fields: [
          { type: 'textarea', key: 'options', label: '选项 (JSON)' },
          { type: 'text', key: 'defaultValue', label: '默认值' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'select-slider':
      return [
        { label: '基础', fields: [
          { type: 'number', key: 'sliderMin', label: '最小值' },
          { type: 'number', key: 'sliderMax', label: '最大值' },
          { type: 'number', key: 'sliderStep', label: '步长' },
          { type: 'number', key: 'defaultValue', label: '默认值' },
        ]},
        { label: '颜色', fields: [
          { type: 'color', key: 'sliderTrack', label: '轨道' },
          { type: 'color', key: 'sliderActive', label: '已选' },
          { type: 'color', key: 'sliderThumb', label: '滑块' },
        ]},
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'trigger-tabs': case 'trigger-button':
      return [
        { label: '内容', fields: [{ type: 'text', key: 'content', label: '文本' }] },
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '激活态', fields: [
          { type: 'color', key: 'activeBg', label: '激活背景' },
          { type: 'color', key: 'activeColor', label: '激活文字' },
        ]},
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    case 'trigger-pager':
      return [
        { label: '基础', fields: [
          { type: 'number', key: 'pageTotal', label: '总数' },
          { type: 'number', key: 'pageSize', label: '每页', unit: '条' },
          { type: 'switch', key: 'showJumper', label: '跳转' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
      ];
    case 'display-label':
      return [
        { label: '内容', fields: [{ type: 'text', key: 'content', label: '文本' }] },
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
      ];
    case 'display-flipper':
      return [
        { label: '基础', fields: [
          { type: 'text', key: 'flipperValue', label: '数值' },
          { type: 'number', key: 'flipperDigits', label: '位数' },
          { type: 'number', key: 'flipperDuration', label: '动画', unit: 'ms' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
      ];
    case 'display-progress':
      return [
        { label: '基础', fields: [
          { type: 'number', key: 'progressValue', label: '进度', unit: '%', min: 0, max: 100 },
          { type: 'select', key: 'progressShape', label: '形状', options: [
            { label: '线性', value: 'line' }, { label: '环形', value: 'circle' },
          ]},
        ]},
        { label: '颜色', fields: [
          { type: 'color', key: 'progressTrack', label: '轨道' },
          { type: 'color', key: 'progressActive', label: '进度' },
        ]},
        { label: '文字', fields: fontGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
    default:
      return [
        { label: '文字', fields: fontGroup },
        { label: '背景', fields: bgGroup },
        { label: '边框', fields: borderGroup },
        { label: '尺寸', fields: sizeGroup },
      ];
  }
}

function SubtypeStylePanel({ el, onUpdate }: {
  el: CanvasElement;
  onUpdate: (patch: Partial<CanvasElement>) => void;
}) {
  const groups = getStyleGroupsForSubtype(el.subtype || '');
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    groups.forEach((g, i) => { m[g.label] = i < 2; });
    return m;
  });
  const props = el.styleProps || {};
  const setVal = (key: string, value: any) => {
    onUpdate({ styleProps: { ...props, [key]: value } });
  };

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between text-[12px] text-[#7d8da6] px-1">
        <span>组件类型</span>
        <span className="text-[#cfe0ff]">{el.subtype}</span>
      </div>
      {groups.map((g) => {
        const open = openMap[g.label];
        return (
          <div key={g.label} className="rounded-md border border-[#1a3a6e] bg-[#0a1830]">
            <button
              type="button"
              className="w-full flex items-center justify-between px-3 py-2 text-[12px] text-[#cfe0ff]"
              onClick={() => setOpenMap((m) => ({ ...m, [g.label]: !open }))}
            >
              <span>{g.label}</span>
              <span className="text-[#7d8da6]">{open ? '−' : '+'}</span>
            </button>
            {open && (
              <div className="px-3 pb-3 space-y-2">
                {g.fields.map((f) => (
                  <StyleFieldRow key={f.key} field={f} value={props[f.key]} onChange={(v) => setVal(f.key, v)} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function StyleFieldRow({ field, value, onChange }: {
  field: StyleField; value: any; onChange: (v: any) => void;
}) {
  const labelEl = <div className="text-[11px] text-[#7d8da6] w-20 shrink-0">{field.label}</div>;
  const inputBase = "flex-1 bg-[#03142d] border border-[#1a3a6e] rounded px-2 py-1 text-[12px] text-[#cfe0ff] outline-none focus:border-[#4a9eff]";

  if (field.type === 'text') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <input className={inputBase} value={value ?? ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  if (field.type === 'textarea') {
    return (
      <div className="space-y-1">
        <div className="text-[11px] text-[#7d8da6]">{field.label}</div>
        <textarea className={inputBase + ' min-h-[60px] resize-y'} value={value ?? ''} placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  if (field.type === 'number') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <div className="flex-1 flex items-center gap-1">
          <input type="number" className={inputBase} value={value ?? ''} min={field.min} max={field.max} step={field.step}
            onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
          {field.unit && <span className="text-[11px] text-[#7d8da6]">{field.unit}</span>}
        </div>
      </div>
    );
  }
  if (field.type === 'color') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <div className="flex-1 flex items-center gap-2">
          <input type="color" className="w-8 h-7 rounded border border-[#1a3a6e] bg-[#03142d] cursor-pointer"
            value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} />
          <input className={inputBase} value={value ?? ''} placeholder="#000000"
            onChange={(e) => onChange(e.target.value)} />
        </div>
      </div>
    );
  }
  if (field.type === 'select') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <select className={inputBase} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">请选择</option>
          {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
    );
  }
  if (field.type === 'switch') {
    return (
      <div className="flex items-center gap-2">
        {labelEl}
        <button type="button" onClick={() => onChange(!value)}
          className={`w-9 h-5 rounded-full transition-colors ${value ? 'bg-[#4a9eff]' : 'bg-[#1a3a6e]'} relative`}>
          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${value ? 'left-4' : 'left-0.5'}`} />
        </button>
      </div>
    );
  }
  return null;
}

// ── Script tab: 数据脚本 + 自定义脚本 ───────────────────────────
function ScriptTabContent({
  scriptItems, onOpenScript, onAddScript, onUpdateScript, onDeleteScript,
}: {
  scriptItems: ScriptItem[];
  onOpenScript?: (scriptId?: string) => void;
  onAddScript?: (category: 'data' | 'custom') => void;
  onUpdateScript?: (id: string, patch: Partial<ScriptItem>) => void;
  onDeleteScript?: (id: string) => void;
}) {
  const renderSection = (category: 'data' | 'custom', title: string, accent: string) => {
    const items = scriptItems.filter(s => s.category === category);
    return (
      <div className="px-3 py-3 border-b border-[#1a3a6e]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="w-1 h-3 rounded-sm" style={{ background: accent }} />
            <span className="text-xs text-[#c8dcf8]">{title}</span>
            <span className="text-[10px] text-[#4a6a96]">({items.length})</span>
          </div>
          <button
            onClick={() => onAddScript?.(category)}
            className="flex items-center gap-1 px-2 h-6 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/40 hover:bg-[#1677ff]/10">
            <Plus className="w-3 h-3" />新增
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-5 space-y-2 rounded border border-dashed border-[#1a3a6e]">
            <div className="w-10 h-10 rounded-full bg-[#1677ff]/10 border border-[#1677ff]/30 flex items-center justify-center">
              <FileCode2 className="w-5 h-5 text-[#4a9eff]" />
            </div>
            <div className="text-[10px] text-[#4a6a96]">通过 JavaScript 自定义{title === '数据脚本' ? '数据处理' : '交互'}逻辑</div>
            <button
              onClick={() => onAddScript?.(category)}
              className="flex items-center gap-1.5 px-3 h-7 rounded text-[11px] text-white bg-gradient-to-r from-[#1677ff] to-[#4a9eff] hover:opacity-90 shadow shadow-[#1677ff]/30">
              <FileCode2 className="w-3 h-3" />编写脚本
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            {items.map((s, idx) => (
              <div key={s.id} className="rounded bg-[#071629] border border-[#1a3a6e] px-2 py-1.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={s.enabled}
                    onChange={e => onUpdateScript?.(s.id, { enabled: e.target.checked })}
                    className="w-3 h-3 accent-[#1677ff]"
                  />
                  <span className="text-[10px] text-[#4a6a96]">脚本{idx + 1}</span>
                  <input
                    value={s.name}
                    onChange={e => onUpdateScript?.(s.id, { name: e.target.value })}
                    className="flex-1 min-w-0 px-1.5 h-6 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
                  />
                  <button
                    title="编辑代码"
                    onClick={() => onOpenScript?.(s.id)}
                    className="p-1 rounded text-[#4a9eff] hover:bg-[#1677ff]/15">
                    <FileCode2 className="w-3 h-3" />
                  </button>
                  <button
                    title="删除"
                    onClick={() => onDeleteScript?.(s.id)}
                    className="p-1 rounded text-[#ef4444] hover:bg-[#ef4444]/10">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                {s.code ? (
                  <div className="text-[10px] text-[#a5e075]">● 已编写 ({s.code.split('\n').length} 行)</div>
                ) : (
                  <div className="text-[10px] text-[#4a6a96]">○ 未编写代码</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const enabledCount = scriptItems.filter(s => s.enabled).length;

  return (
    <div className="flex flex-col">
      {renderSection('data', '数据脚本', '#22c55e')}
      {renderSection('custom', '自定义脚本', '#a855f7')}
      {scriptItems.length > 0 && (
        <div className="px-3 py-2 text-[10px] text-[#4a6a96] flex items-center justify-between">
          <span>共 {scriptItems.length} 个脚本</span>
          <span>已启用 <span className="text-[#a5e075]">{enabledCount}</span></span>
        </div>
      )}
    </div>
  );
}

// ── Modal-specific inspector sub-panel ────────────────────────
function ModalGraphicSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [showMask, setShowMask] = useState(true);
  const [closable, setClosable] = useState(true);
  const [maskClose, setMaskClose] = useState(true);
  const [position, setPosition] = useState('居中');
  const [animType, setAnimType] = useState('缩放淡入');
  const [titleBg, setTitleBg] = useState('#0d1f3c');
  const [headerColor, setHeaderColor] = useState('#a855f7');
  const [radius, setRadius] = useState(8);
  const [paddingH, setPaddingH] = useState(16);
  const [paddingV, setPaddingV] = useState(12);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 pb-2 border-b border-[#1a3a6e]">
        <PanelTop className="w-3.5 h-3.5 text-[#a855f7]" />
        <span className="text-xs text-[#c8dcf8]">弹窗配置</span>
      </div>

      <div className="text-[11px] text-[#4a6a96] mb-1">外观</div>
      <RowField label="背景色">
        <div className="flex items-center gap-2">
          <input type="color" value={el.bg.startsWith('#') ? el.bg : '#0d1f3c'}
            onChange={e => onUpdate({ bg: e.target.value })}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={el.bg} onChange={e => onUpdate({ bg: e.target.value })}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="标题栏色">
        <div className="flex items-center gap-2">
          <input type="color" value={titleBg} onChange={e => setTitleBg(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={titleBg} onChange={e => setTitleBg(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="主题色">
        <div className="flex items-center gap-2">
          <input type="color" value={headerColor} onChange={e => setHeaderColor(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <span className="text-[11px] text-[#8ba8c8]">边框/按钮颜色</span>
        </div>
      </RowField>
      <RowField label="圆角">
        <div className="flex items-center gap-2">
          <input type="range" min={0} max={24} value={radius} onChange={e => setRadius(Number(e.target.value))}
            className="flex-1 accent-[#a855f7]" />
          <span className="text-[11px] text-[#8ba8c8] w-6 text-right">{radius}</span>
        </div>
      </RowField>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">水平内边距</div>
          <input type="number" value={paddingH} onChange={e => setPaddingH(Number(e.target.value))}
            className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
        <div>
          <div className="text-[10px] text-[#4a6a96] mb-1">垂直内边距</div>
          <input type="number" value={paddingV} onChange={e => setPaddingV(Number(e.target.value))}
            className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </div>

      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">行为</div>
      <RowField label="遮罩层">
        <div className="flex items-center gap-2">
          <Toggle on={showMask} onChange={setShowMask} />
          <span className="text-[11px] text-[#c8dcf8]">显示遮罩</span>
        </div>
      </RowField>
      <RowField label="关闭按钮">
        <div className="flex items-center gap-2">
          <Toggle on={closable} onChange={setClosable} />
          <span className="text-[11px] text-[#c8dcf8]">显示关闭</span>
        </div>
      </RowField>
      <RowField label="点击遮罩">
        <div className="flex items-center gap-2">
          <Toggle on={maskClose} onChange={setMaskClose} />
          <span className="text-[11px] text-[#c8dcf8]">关闭弹窗</span>
        </div>
      </RowField>
      <RowField label="弹出位置">
        <select value={position} onChange={e => setPosition(e.target.value)}
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          <option>居中</option><option>顶部</option><option>底部</option><option>左侧</option><option>右侧</option>
        </select>
      </RowField>
      <RowField label="动画方式">
        <select value={animType} onChange={e => setAnimType(e.target.value)}
          className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          <option>缩放淡入</option><option>顶部滑入</option><option>底部滑入</option><option>左侧滑入</option><option>右侧滑入</option><option>淡入</option>
        </select>
      </RowField>
      <RowField label="全局样式">
        <div className="px-2 py-1.5 rounded bg-[#03142d] border border-[#1a3a6e] text-[11px] text-[#4a9eff]">
          .go-modal-box
        </div>
      </RowField>
    </div>
  );
}

// ── Tabs-specific inspector sub-panel ─────────────────────────
function TabsGraphicSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [tabCount, setTabCount] = useState(3);
  const [tabPos, setTabPos] = useState('顶部');
  const [tabStyle, setTabStyle] = useState('线条');
  const [activeColor, setActiveColor] = useState('#06b6d4');
  const [inactiveColor, setInactiveColor] = useState('#8ba8c8');
  const [tabBg, setTabBg] = useState('#0a1f3e');
  const [tabH, setTabH] = useState(36);
  const [animated, setAnimated] = useState(true);
  const [lazyLoad, setLazyLoad] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 pb-2 border-b border-[#1a3a6e]">
        <Layers2 className="w-3.5 h-3.5 text-[#06b6d4]" />
        <span className="text-xs text-[#c8dcf8]">Tab 标签页配置</span>
      </div>

      <div className="text-[11px] text-[#4a6a96] mb-1">标签设置</div>
      <RowField label="标签数量">
        <div className="flex items-center gap-2">
          <input type="range" min={1} max={8} value={tabCount} onChange={e => setTabCount(Number(e.target.value))}
            className="flex-1 accent-[#06b6d4]" />
          <span className="text-[11px] text-[#8ba8c8] w-4 text-right">{tabCount}</span>
        </div>
      </RowField>
      <RowField label="标签位置">
        <div className="grid grid-cols-4 gap-1">
          {['顶部', '底部', '左侧', '右侧'].map(p => (
            <button key={p} onClick={() => setTabPos(p)}
              className={`h-6 text-[10px] rounded border transition-all ${tabPos === p ? 'border-[#06b6d4] text-[#06b6d4] bg-[#06b6d4]/10' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#06b6d4]/50'}`}>
              {p}
            </button>
          ))}
        </div>
      </RowField>
      <RowField label="标签样式">
        <div className="grid grid-cols-3 gap-1">
          {['线条', '胶囊', '卡片'].map(s => (
            <button key={s} onClick={() => setTabStyle(s)}
              className={`h-6 text-[10px] rounded border transition-all ${tabStyle === s ? 'border-[#06b6d4] text-[#06b6d4] bg-[#06b6d4]/10' : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#06b6d4]/50'}`}>
              {s}
            </button>
          ))}
        </div>
      </RowField>
      <RowField label="标签栏高">
        <div className="flex items-center gap-2">
          <input type="range" min={24} max={56} value={tabH} onChange={e => setTabH(Number(e.target.value))}
            className="flex-1 accent-[#06b6d4]" />
          <span className="text-[11px] text-[#8ba8c8] w-6 text-right">{tabH}</span>
        </div>
      </RowField>

      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">颜色</div>
      <RowField label="激活色">
        <div className="flex items-center gap-2">
          <input type="color" value={activeColor} onChange={e => setActiveColor(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={activeColor} onChange={e => setActiveColor(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="非激活色">
        <div className="flex items-center gap-2">
          <input type="color" value={inactiveColor} onChange={e => setInactiveColor(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={inactiveColor} onChange={e => setInactiveColor(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="标签栏背景">
        <div className="flex items-center gap-2">
          <input type="color" value={tabBg} onChange={e => setTabBg(e.target.value)}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={tabBg} onChange={e => setTabBg(e.target.value)}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>
      <RowField label="内容区背景">
        <div className="flex items-center gap-2">
          <input type="color" value={el.bg.startsWith('#') ? el.bg : '#071629'}
            onChange={e => onUpdate({ bg: e.target.value })}
            className="w-7 h-7 rounded border border-[#1a3a6e] cursor-pointer" />
          <input value={el.bg} onChange={e => onUpdate({ bg: e.target.value })}
            className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
        </div>
      </RowField>

      <div className="text-[11px] text-[#4a6a96] mt-2 mb-1">行为</div>
      <RowField label="切换动画">
        <div className="flex items-center gap-2">
          <Toggle on={animated} onChange={setAnimated} />
          <span className="text-[11px] text-[#c8dcf8]">启用过渡</span>
        </div>
      </RowField>
      <RowField label="懒加载">
        <div className="flex items-center gap-2">
          <Toggle on={lazyLoad} onChange={setLazyLoad} />
          <span className="text-[11px] text-[#c8dcf8]">延迟渲染</span>
        </div>
      </RowField>
      <div className="pt-2 border-t border-[#1a3a6e]">
        <div className="text-[10px] text-[#4a6a96] mb-2">标签名称</div>
        <div className="space-y-1">
          {Array.from({ length: tabCount }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-[10px] text-[#4a6a96] w-8 shrink-0">Tab{i + 1}</span>
              <input defaultValue={`选项卡${i + 1}`}
                className="flex-1 px-2 h-6 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#06b6d4]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ShapeSub({ el, onUpdate }: { el: CanvasElement; onUpdate: (p: Partial<CanvasElement>) => void }) {
  const [rotX, setRotX] = useState(0);
  const [rotY, setRotY] = useState(0);
  const [skewX, setSkewX] = useState(0);
  const [skewY, setSkewY] = useState(0);
  const [scaleX, setScaleX] = useState(1);
  const [scaleY, setScaleY] = useState(1);
  const [scaleLink, setScaleLink] = useState(true);
  const [crop, setCrop] = useState(false);

  const onScaleX = (v: number) => { setScaleX(v); if (scaleLink) setScaleY(v); };
  const onScaleY = (v: number) => { setScaleY(v); if (scaleLink) setScaleX(v); };

  return (
    <div className="space-y-4">
      <div>
        <div className="text-[11px] text-[#4a6a96] mb-2">旋转°</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <SliderField label="Z轴(平面)-旋转" min={-180} max={180} v={el.rotation || 0} on={n => onUpdate({ rotation: n })} />
          <SliderField label="X轴-旋转" min={-180} max={180} v={rotX} on={setRotX} />
          <SliderField label="Y轴-旋转" min={-180} max={180} v={rotY} on={setRotY} />
        </div>
      </div>
      <div>
        <div className="text-[11px] text-[#4a6a96] mb-2">倾斜°</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <SliderField label="X轴-倾斜" min={-90} max={90} v={skewX} on={setSkewX} />
          <SliderField label="Y轴-倾斜" min={-90} max={90} v={skewY} on={setSkewY} />
        </div>
      </div>
      <div>
        <div className="text-[11px] text-[#4a6a96] mb-2 flex items-center gap-2">
          <span>缩放</span>
          <button onClick={() => setScaleLink(v => !v)}
            className={`ml-auto w-5 h-5 rounded flex items-center justify-center border ${scaleLink ? 'border-[#1677ff] bg-[#1677ff]/20 text-[#4a9eff]' : 'border-[#1a3a6e] text-[#8ba8c8]'}`}>
            <Link className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <SliderField label="X轴-缩放" min={0} max={3} step={0.1} v={scaleX} on={onScaleX} />
          <SliderField label="Y轴-缩放" min={0} max={3} step={0.1} v={scaleY} on={onScaleY} />
        </div>
      </div>
      <div className="flex items-center gap-2 pt-2 border-t border-[#1a3a6e]">
        <Crop className="w-3.5 h-3.5 text-[#4a9eff]" />
        <span className="text-[11px] text-[#c8dcf8]">启用裁切</span>
        <Toggle on={crop} onChange={setCrop} />
      </div>
    </div>
  );
}

function FilterSub() {
  const [filters, setFilters] = useState({ blur: 0, brightness: 100, contrast: 100, saturate: 100, hueRotate: 0, opacity: 100 });
  const items: { k: keyof typeof filters; label: string; min: number; max: number; unit: string }[] = [
    { k: 'opacity', label: '透明度', min: 0, max: 100, unit: '%' },
    { k: 'blur', label: '模糊', min: 0, max: 20, unit: 'px' },
    { k: 'brightness', label: '亮度', min: 0, max: 200, unit: '%' },
    { k: 'contrast', label: '对比度', min: 0, max: 200, unit: '%' },
    { k: 'saturate', label: '饱和度', min: 0, max: 200, unit: '%' },
    { k: 'hueRotate', label: '色相', min: 0, max: 360, unit: '°' },
  ];
  return (
    <div className="space-y-3">
      {items.map(it => (
        <div key={it.k}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-[#8ba8c8]">{it.label}</span>
            <span className="text-[10px] text-[#4a6a96]">{filters[it.k]}{it.unit}</span>
          </div>
          <input type="range" min={it.min} max={it.max} value={filters[it.k]}
            onChange={e => setFilters(f => ({ ...f, [it.k]: Number(e.target.value) }))}
            className="w-full accent-[#1677ff]" />
        </div>
      ))}
      <button className="w-full h-7 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">重置滤镜</button>
    </div>
  );
}

function AdvancedSub() {
  const [thru, setThru] = useState(false);
  const [hover, setHover] = useState(false);
  return (
    <div className="space-y-3">
      <RowField label="事件穿透">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#c8dcf8]">启用</span>
          <Toggle on={thru} onChange={setThru} />
        </div>
        <div className="text-[10px] text-[#4a6a96] mt-1">事件将穿透到下方图层的组件，【远程页面】除外</div>
      </RowField>
      <RowField label="容器超出">
        <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
          <option>请选择</option><option>隐藏(hidden)</option><option>显示(visible)</option><option>滚动(scroll)</option><option>自动(auto)</option>
        </select>
        <div className="text-[10px] text-[#4a6a96] mt-0.5">滚动条处理（默认不处理）</div>
      </RowField>
      <RowField label="悬浮样式">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#c8dcf8]">启用</span>
          <Toggle on={hover} onChange={setHover} />
        </div>
        <div className="text-[10px] text-[#4a6a96] mt-1">鼠标悬停变成小手</div>
      </RowField>
      <RowField label="配置编辑">
        <button className="w-full h-8 rounded text-xs text-white bg-gradient-to-r from-[#1677ff] to-[#06b6d4] hover:opacity-90">点击编辑配置</button>
      </RowField>
      <RowField label="样式编辑">
        <button className="w-full h-8 rounded text-xs text-white bg-gradient-to-r from-[#a855f7] to-[#ec4899] hover:opacity-90">点击编辑样式</button>
      </RowField>
    </div>
  );
}

function AnimationTabContent() {
  const [enabled, setEnabled] = useState(false);
  const [loop, setLoop] = useState(true);
  const [group, setGroup] = useState<'common' | 'emphasis' | 'enter' | 'exit' | 'special'>('common');
  const [selected, setSelected] = useState('渐隐渐显');

  const groups: Record<typeof group, string[]> = {
    common: ['渐隐渐显', '缩小放大', '放大缩小', '顺时针旋转', '逆时针旋转', '回旋转', '上下浮动', '左右浮动'],
    emphasis: ['闪烁', '心跳', '抖动', '摇摆', '橡皮筋', '果冻'],
    enter: ['左侧滑入', '右侧滑入', '顶部滑入', '底部滑入', '淡入', '弹入'],
    exit: ['左侧滑出', '右侧滑出', '顶部滑出', '底部滑出', '淡出', '弹出'],
    special: ['翻转', '镜头拉近', '撕裂', '波纹', '闪光'],
  };

  return (
    <div className="flex flex-col">
      <div className="p-3 flex items-center gap-2 border-b border-[#1a3a6e]">
        <span className="text-xs text-[#c8dcf8]">启用动画</span>
        <Toggle on={enabled} onChange={setEnabled} />
      </div>

      <div className="p-3 space-y-3">
        <div className="px-3 py-2 rounded border border-[#1677ff] text-[#4a9eff] text-xs bg-[#1677ff]/10">{selected}</div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">循环播放</span>
          <Toggle on={loop} onChange={setLoop} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">动画曲线</span>
          <select className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
            <option>慢快慢</option><option>线性</option><option>缓入</option><option>缓出</option><option>��入缓出</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">交替方向</span>
          <select className="flex-1 px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
            <option>默认</option><option>反向</option><option>交替</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">动画时长</span>
          <div className="flex-1 relative">
            <input type="number" defaultValue={2} className="w-full px-2 pr-8 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">秒</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#4a6a96] w-16">动画延迟</span>
          <div className="flex-1 relative">
            <input type="number" defaultValue={0} className="w-full px-2 pr-8 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">秒</span>
          </div>
        </div>
      </div>

      <div className="px-3 flex border-b border-[#1a3a6e]">
        {([
          { k: 'common', l: '常用' },
          { k: 'emphasis', l: '强调' },
          { k: 'enter', l: '移入' },
          { k: 'exit', l: '退出' },
          { k: 'special', l: '特殊' },
        ] as const).map(t => (
          <button key={t.k} onClick={() => setGroup(t.k)}
            className={`flex-1 h-8 text-[11px] relative ${group === t.k ? 'text-[#4a9eff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
            {t.l}
            {group === t.k && <div className="absolute bottom-0 left-3 right-3 h-0.5 bg-[#1677ff] rounded-full" />}
          </button>
        ))}
      </div>

      <div className="p-3 grid grid-cols-3 gap-2">
        {groups[group].map(name => (
          <button
            key={name}
            onClick={() => setSelected(name)}
            className={`h-8 rounded text-[11px] transition-all border ${selected === name
              ? 'border-[#1677ff] text-[#4a9eff] bg-[#1677ff]/10'
              : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff]/50 hover:text-[#c8dcf8]'}`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="p-3 flex items-center gap-2 border-t border-[#1a3a6e]">
        <button className="flex-1 h-8 rounded text-xs text-white bg-[#1677ff] hover:bg-[#1677ff]/90">添加动画</button>
        <button className="flex-1 h-8 rounded text-xs text-[#8ba8c8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff]">重置选择</button>
      </div>
      <div className="px-3 pb-3 text-[10px] text-[#4a6a96]">注意：有些动画效果相互冲突，无法同时设置。</div>
    </div>
  );
}

function DataTabContent({ el }: { el: CanvasElement }) {
  const [src, setSrc] = useState<'static' | 'dynamic' | 'public'>('static');

  return (
    <div className="flex flex-col">
      <div className="px-3 pt-3 flex gap-1">
        {([
          { k: 'static', l: '静态数据', icon: Database },
          { k: 'dynamic', l: '动态接口', icon: Globe2 },
          { k: 'public', l: '公共接口', icon: Wifi },
        ] as const).map(t => {
          const I = t.icon;
          return (
            <button key={t.k} onClick={() => setSrc(t.k)}
              className={`flex-1 h-7 rounded text-[11px] flex items-center justify-center gap-1 transition-all ${src === t.k
                ? 'bg-[#1677ff] text-white'
                : 'bg-[#03142d] border border-[#1a3a6e] text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
              <I className="w-3 h-3" />{t.l}
            </button>
          );
        })}
      </div>

      {src === 'dynamic' && (
        <div className="p-3"><DynamicDataPanel componentName={el.name} /></div>
      )}
      {false && (
        <div className="p-3 space-y-3">
          <div className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 space-y-3">
            <div className="text-[11px] text-[#4a6a96]">请求配置</div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="px-2 h-7 rounded text-xs bg-[#1677ff]/10 border border-[#1677ff] text-[#4a9eff] flex items-center">普通请求</div>
                <div className="text-[10px] text-[#4a6a96] mt-0.5">类型</div>
              </div>
              <div>
                <select className="w-full px-2 h-7 rounded text-xs bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
                  <option>get</option><option>post</option><option>put</option><option>delete</option>
                </select>
                <div className="text-[10px] text-[#4a6a96] mt-0.5">方式</div>
              </div>
              <div>
                <input placeholder="暂无" className="w-full px-2 h-7 rounded text-xs bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
                <div className="text-[10px] text-[#4a6a96] mt-0.5">组件间隔(秒)</div>
              </div>
              <div>
                <input placeholder="暂无" className="w-full px-2 h-7 rounded text-xs bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
                <div className="text-[10px] text-[#4a6a96] mt-0.5">全局间隔(分)</div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#4a6a96] w-16">源地址</span>
                <input placeholder="暂无" className="flex-1 px-2 h-7 rounded text-xs bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#4a6a96] w-16">组件地址</span>
                <input placeholder="暂无" className="flex-1 px-2 h-7 rounded text-xs bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-[#4a6a96]">说明</span>
            <button className="flex-1 h-7 rounded text-xs text-[#a855f7] bg-[#a855f7]/10 border border-[#a855f7]/30 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3" />AI 一键解析
            </button>
            <button className="flex-1 h-7 rounded text-xs text-white bg-[#1677ff] flex items-center justify-center gap-1">
              <Zap className="w-3 h-3" />发送请求
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[#4a9eff]"><span className="w-1.5 h-1.5 rounded-full bg-[#4a9eff]" />数据过滤</div>
            <div className="text-[10px] text-[#4a6a96]">过滤器默认处理接口返回值的「data」字段</div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#4a6a96] w-20 shrink-0">初始化过滤器</span>
              <button className="flex-1 h-7 rounded text-[11px] text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10 hover:bg-[#1677ff]/20">+ 修改</button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#4a6a96] w-20 shrink-0">全局过滤器</span>
              <select className="flex-1 px-2 h-7 rounded text-[11px] bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
                <option>请选择过滤器</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] text-[#4a9eff]"><span className="w-1.5 h-1.5 rounded-full bg-[#4a9eff]" />数据内容</div>
            <div className="flex items-center gap-2">
              <button className="flex-1 h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1">
                <Code2 className="w-3 h-3" />编辑
              </button>
              <button className="flex-1 h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1">
                <Upload className="w-3 h-3 rotate-180" />下载
              </button>
            </div>
            <pre className="text-[10px] text-[#8ba8c8] bg-[#03142d] border border-[#1a3a6e] rounded p-2 overflow-auto h-24">{`1  "https://goviewpro.tos-cn-beijing.\n   volces.com/charts-icons.svg"`}</pre>
          </div>
        </div>
      )}

      {src === 'static' && <StaticDataPanel el={el} />}

      {src === 'public' && (
        <div className="p-3 space-y-2">
          {['天气接口', '股票接口', '汇率接口', '地理位置', '随机数据'].map(n => (
            <div key={n} className="flex items-center justify-between px-3 py-2 rounded border border-[#1a3a6e] bg-[#03142d] hover:border-[#1677ff]">
              <span className="text-xs text-[#c8dcf8]">{n}</span>
              <button className="text-[10px] text-[#4a9eff]">使用</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const DEFAULT_STATIC_JSON = `{
  "dimensions": [
    "product",
    "data1",
    "data2"
  ],
  "source": [
    {
      "product": "Mon",
      "data1": 120,
      "data2": 130
    },
    {
      "product": "Tue",
      "data1": 200,
      "data2": 130
    },
    {
      "product": "Wed",
      "data1": 150,
      "data2": 312
    },
    {
      "product": "Thu",
      "data1": 80,
      "data2": 268
    }
  ]
}`;

interface MapRow { src: string; map: string; status: 'category' | 'success'; checked?: boolean; }

function StaticDataPanel({ el }: { el: CanvasElement }) {
  const [rows, setRows] = useState<MapRow[]>([
    { src: 'product', map: 'product', status: 'category' },
    { src: 'data1', map: 'data1', status: 'success', checked: true },
    { src: 'data2', map: 'data2', status: 'success', checked: true },
  ]);
  const [json, setJson] = useState(DEFAULT_STATIC_JSON);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState(json);
  const [parseError, setParseError] = useState<string | null>(null);

  const updateMap = (idx: number, value: string) =>
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, map: value } : r)));
  const toggleChecked = (idx: number) =>
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, checked: !r.checked } : r)));

  const openEditor = () => { setDraft(json); setParseError(null); setEditorOpen(true); };
  const saveEditor = () => {
    try { JSON.parse(draft); setJson(draft); setEditorOpen(false); }
    catch (err: any) { setParseError(err.message || 'JSON 解析失败'); }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => { setJson(String(reader.result || '')); };
    reader.readAsText(f);
    e.target.value = '';
  };
  const handleDownload = () => {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${el.name || 'static-data'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = json.split('\n');

  return (
    <div className="p-3 space-y-3">
      {/* 数据映射 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-[#22c55e]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />数据映射
          </div>
          <button title="刷新" className="text-[#8ba8c8] hover:text-[#4a9eff]"><RotateCw className="w-3 h-3" /></button>
        </div>
        <div className="rounded border border-[#1a3a6e] bg-[#03142d] overflow-hidden">
          <div className="grid grid-cols-[1fr_1fr_auto] px-3 py-2 text-[10px] text-[#4a6a96] border-b border-[#1a3a6e] bg-[#0a1f3e]">
            <span>源字段</span>
            <span>映射</span>
            <span className="pl-2">状态&过滤</span>
          </div>
          {rows.map((r, i) => (
            <div key={r.src} className="grid grid-cols-[1fr_1fr_auto] px-3 py-2 items-center gap-2 border-b border-[#1a3a6e]/60 last:border-b-0">
              <span className="text-[11px] text-[#c8dcf8]">{r.src}</span>
              <input
                value={r.map}
                onChange={e => updateMap(i, e.target.value)}
                className="px-2 h-6 rounded text-[11px] bg-[#0a1f3e] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]"
              />
              <div className="flex items-center gap-1.5 pl-2 text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
                {r.status === 'category' ? (
                  <span className="text-[#c8dcf8]">图表分类</span>
                ) : (
                  <button
                    onClick={() => toggleChecked(i)}
                    className="flex items-center gap-1 text-[#22c55e]"
                  >
                    <span className={`w-3 h-3 rounded-sm flex items-center justify-center border ${r.checked ? 'bg-[#22c55e] border-[#22c55e]' : 'border-[#4a6a96]'}`}>
                      {r.checked && <Check className="w-2.5 h-2.5 text-white" />}
                    </span>
                    成功
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 数据内容 */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] text-[#22c55e]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />数据内容
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openEditor}
            className="flex-1 h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1"
          ><Code2 className="w-3 h-3" />编辑</button>
          <label className="flex-1">
            <input type="file" accept=".json,.txt" className="hidden" onChange={handleImport} />
            <div className="h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1 cursor-pointer">
              <Upload className="w-3 h-3" />导入
            </div>
          </label>
          <button
            onClick={handleDownload}
            className="flex-1 h-7 rounded text-[11px] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center gap-1"
          ><Download className="w-3 h-3" />下载</button>
          <button title="说明" className="w-7 h-7 rounded border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#1677ff] hover:text-[#4a9eff] flex items-center justify-center">
            <span className="text-[12px]">?</span>
          </button>
        </div>
        <div className="rounded border border-[#1a3a6e] bg-[#03142d] overflow-hidden">
          <div className="flex font-mono text-[11px] leading-[18px] max-h-[260px] overflow-auto scrollbar-thin">
            <div className="shrink-0 px-2 py-2 text-right text-[#4a6a96] select-none border-r border-[#1a3a6e] bg-[#0a1f3e]/60">
              {lines.map((_, i) => <div key={i}>{i + 1}</div>)}
            </div>
            <pre className="flex-1 px-2 py-2 text-[#c8dcf8] whitespace-pre">{lines.map((l, i) => (
              <div key={i}>{highlightJsonLine(l)}</div>
            ))}</pre>
          </div>
        </div>
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[420] flex items-center justify-center bg-black/60" onClick={() => setEditorOpen(false)}>
          <div className="w-[640px] max-h-[88vh] flex flex-col rounded-lg bg-[#0d2347] border border-[#1a3a6e] shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1a3a6e]">
              <span className="text-sm text-[#e8f4ff]" style={{ fontWeight: 600 }}>
                组件数据在线编辑 — {el.name}
              </span>
              <button onClick={() => setEditorOpen(false)} className="text-[#8ba8c8] hover:text-[#e8f4ff]"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              <textarea
                value={draft}
                onChange={e => { setDraft(e.target.value); if (parseError) setParseError(null); }}
                spellCheck={false}
                className="w-full h-[420px] px-3 py-2.5 rounded font-mono text-[12px] bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] outline-none resize-none focus:border-[#1677ff] whitespace-pre"
              />
              {parseError && (
                <div className="mt-2 px-2.5 py-1.5 rounded text-[11px] text-[#ff4d4f] bg-[#ff4d4f]/10 border border-[#ff4d4f]/40">{parseError}</div>
              )}
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-t border-[#1a3a6e]">
              <div className="flex items-center gap-3 text-[11px] text-[#8ba8c8]">
                <span className="px-1.5 py-0.5 rounded bg-[#1a3a6e] text-[#c8dcf8]">shift + alt + f</span>
                <span>1. 格式化代码</span>
                <span className="px-1.5 py-0.5 rounded bg-[#faad14]/20 text-[#faad14]">右键 -&gt; Format Document</span>
                <span>2. 字符串需要采用英文双引号包裹，否则会报错</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setEditorOpen(false)} className="px-4 h-7 rounded text-[11px] text-[#8ba8c8] border border-[#1a3a6e] hover:text-[#e8f4ff]">取消</button>
                <button onClick={saveEditor} className="px-4 h-7 rounded text-[11px] text-white bg-[#1677ff] hover:bg-[#0958d9]">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function highlightJsonLine(line: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|(\b-?\d+(?:\.\d+)?\b)|(\btrue|false|null\b)|([\[\]\{\},])/g;
  let last = 0; let m: RegExpExecArray | null; let key = 0;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) parts.push(line.slice(last, m.index));
    if (m[1]) {
      const isKey = !!m[2];
      parts.push(<span key={key++} style={{ color: isKey ? '#7dd3fc' : '#a5d6a7' }}>{m[1]}</span>);
      if (m[2]) parts.push(<span key={key++} style={{ color: '#c8dcf8' }}>{m[2]}</span>);
    } else if (m[3]) {
      parts.push(<span key={key++} style={{ color: '#fbbf24' }}>{m[3]}</span>);
    } else if (m[4]) {
      parts.push(<span key={key++} style={{ color: '#c084fc' }}>{m[4]}</span>);
    } else if (m[5]) {
      parts.push(<span key={key++} style={{ color: '#94a3b8' }}>{m[5]}</span>);
    }
    last = re.lastIndex;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts.length ? parts : line || '\u00A0';
}

function HotkeyCaptureInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [capturing, setCapturing] = useState(false);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!capturing) return;
    e.preventDefault();
    e.stopPropagation();
    const k = e.key;
    if (k === 'Control' || k === 'Shift' || k === 'Alt' || k === 'Meta') return;
    const parts: string[] = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    if (e.metaKey) parts.push('Meta');
    parts.push(k.length === 1 ? k.toUpperCase() : k);
    onChange(parts.join('+'));
    setCapturing(false);
  };
  return (
    <input
      readOnly
      value={capturing ? '请按下按键...' : (value || '点击捕获按键')}
      onFocus={() => setCapturing(true)}
      onBlur={() => setCapturing(false)}
      onKeyDown={onKeyDown}
      className={`flex-1 text-[10px] px-2 py-1 rounded outline-none cursor-pointer
        ${capturing
          ? 'bg-[#1677ff]/20 border border-[#1677ff] text-[#4a9eff]'
          : 'bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] focus:border-[#1677ff]'}`}
    />
  );
}

function EventTabContent({
  el,
  boundScript,
  eventBindings,
  onSetEventBinding,
  allElements,
  allElementScripts,
}: {
  el: CanvasElement;
  boundScript?: string;
  eventBindings: Record<string, string>;
  onSetEventBinding: (evKey: string, fnName: string) => void;
  allElements?: Array<{ id: string; name: string }>;
  allElementScripts?: Record<string, string>;
}) {
  const [sub, setSub] = useState<'interaction' | 'basic' | 'advanced'>('interaction');
  const scriptFunctions = parseFunctionNames(boundScript ?? '');
  const [editorOpen, setEditorOpen] = useState(false);
  const [events, setEvents] = useState<{ id: string; name: string }[]>([]);

  const baseCode = `// 单击
async click (mouseEvent, components) {
},

// 双击
async dblclick (mouseEvent, components) {
},

// 鼠标移入
async mouseenter (mouseEvent, components) {
},

// 鼠标移出
async mouseleave (mouseEvent, components) {
},`;

  const advCode = `// 渲染之后
async vnodeMounted (e, components, echarts, node_modules) {
},

// 渲染之前
async vnodeBeforeMount (e, components, echarts, node_modules) {
},`;

  return (
    <div className="flex">
      <div className="w-10 shrink-0 border-r border-[#1a3a6e] bg-[#03142d]/50">
        {([
          { k: 'interaction' as const, label: '交互' },
          { k: 'basic' as const, label: '基础事件' },
          { k: 'advanced' as const, label: '高级事件' },
        ]).map(t => {
          const active = sub === t.k;
          return (
            <button
              key={t.k}
              onClick={() => setSub(t.k)}
              className={`relative w-full py-3 flex flex-col items-center transition-all
                ${active ? 'text-[#4a9eff] bg-[#1677ff]/10' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
            >
              {active && <div className="absolute left-0 top-2 bottom-2 w-0.5 bg-[#1677ff] rounded-r" />}
              <span className="text-[10px] [writing-mode:vertical-rl] tracking-widest">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 p-3 min-w-0 space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-[#1a3a6e]">
          <span className="text-[11px] text-[#4a6a96]">组件 ID：</span>
          <span className="text-[11px] text-[#c8dcf8] truncate">{el.id}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-[#c8dcf8]">
            {sub === 'interaction' && '交互事件配置'}
            {sub === 'basic' && '自定义基础事件配置'}
            {sub === 'advanced' && '自定义高级事件配置'}
          </span>
          <button
            onClick={() => setEditorOpen(true)}
            className="px-2 h-7 rounded text-xs text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10 hover:bg-[#1677ff]/20 flex items-center gap-1"
          >
            <Code2 className="w-3 h-3" />编辑
          </button>
        </div>

        {sub === 'interaction' && (
          events.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-[#4a6a96]">
              <FileBox className="w-14 h-14 mb-2 opacity-40" />
              <span className="text-xs">暂无数据</span>
            </div>
          ) : (
            <div className="space-y-2">
              {events.map(e => (
                <div key={e.id} className="px-3 py-2 rounded border border-[#1a3a6e] bg-[#03142d] text-xs text-[#c8dcf8]">{e.name}</div>
              ))}
            </div>
          )
        )}

        {sub === 'basic' && (
          <pre className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 text-[11px] leading-5 overflow-auto whitespace-pre-wrap break-words">
            {baseCode.split('\n').map((ln, i) => {
              const isComment = ln.trim().startsWith('//');
              const isAsync = ln.trim().startsWith('async');
              return (
                <div key={i} className={isComment ? 'text-[#06b6d4]' : isAsync ? 'text-[#a855f7]' : 'text-[#c8dcf8]'}>
                  {ln || '\u00A0'}
                </div>
              );
            })}
          </pre>
        )}

        {sub === 'advanced' && (
          <pre className="rounded border border-[#1a3a6e] bg-[#03142d] p-3 text-[11px] leading-5 overflow-auto whitespace-pre-wrap break-words">
            {advCode.split('\n').map((ln, i) => {
              const isComment = ln.trim().startsWith('//');
              const isAsync = ln.trim().startsWith('async');
              return (
                <div key={i} className={isComment ? 'text-[#06b6d4]' : isAsync ? 'text-[#a855f7]' : 'text-[#c8dcf8]'}>
                  {ln || '\u00A0'}
                </div>
              );
            })}
          </pre>
        )}

        {/* ── 绑定脚本 ────────────────────────────────────��──── */}
        <div className="mt-3 pt-3 border-t border-[#1a3a6e] space-y-2">
          <div className="flex items-center gap-1.5 mb-1">
            <Code2 className="w-3 h-3 text-[#4a9eff]" />
            <span className="text-[10px] text-[#4a6a96] tracking-wider">绑定脚本函数</span>
          </div>
          {scriptFunctions.length === 0 ? (
            <div className="px-3 py-2 rounded bg-[#03142d] border border-[#1a3a6e] text-[10px] text-[#4a6a96]">
              请先在「脚本」tab 编写并保存函数后使用
            </div>
          ) : (
            <div className="space-y-3">
              {(['mouse', 'keyboard', 'other'] as const).map(group => {
                const items = SCRIPT_EVENT_TYPES.filter(ev => ev.kind === group);
                if (items.length === 0) return null;
                const groupLabel = group === 'mouse' ? '鼠标事件' : group === 'keyboard' ? '键盘事件' : '其他';
                return (
                  <div key={group} className="space-y-1.5">
                    <div className="text-[10px] text-[#4a9eff] tracking-wider">{groupLabel}</div>
                    {items.map(ev => {
                      const isKeyboard = ev.kind === 'keyboard';
                      const hotkey = eventBindings[`${ev.key}__hotkey`] ?? '';
                      const scope = eventBindings[`${ev.key}__scope`] ?? 'selected';
                      return (
                        <div key={ev.key} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-[#8ba8c8] w-24 shrink-0">{ev.label}</span>
                            <select
                              value={eventBindings[ev.key] ?? ''}
                              onChange={e => onSetEventBinding(ev.key, e.target.value)}
                              className="flex-1 bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]"
                            >
                              <option value="">-- 未绑定 --</option>
                              {scriptFunctions.map(fn => (
                                <option key={fn} value={fn}>{fn}</option>
                              ))}
                            </select>
                          </div>
                          {isKeyboard && eventBindings[ev.key] && (
                            <div className="flex items-center gap-2 pl-24">
                              <HotkeyCaptureInput
                                value={hotkey}
                                onChange={v => onSetEventBinding(`${ev.key}__hotkey`, v)}
                              />
                              <select
                                value={scope}
                                onChange={e => onSetEventBinding(`${ev.key}__scope`, e.target.value)}
                                className="bg-[#03142d] border border-[#1a3a6e] text-[#c8dcf8] text-[10px] px-2 py-1 rounded outline-none focus:border-[#1677ff]"
                                title="作用域"
                              >
                                <option value="global">全局</option>
                                <option value="selected">仅选中时</option>
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
          {/* Binding summary badge */}
          {SCRIPT_EVENT_TYPES.some(ev => eventBindings[ev.key]) && (
            <div className="flex flex-wrap gap-1 pt-1">
              {SCRIPT_EVENT_TYPES.filter(ev => eventBindings[ev.key]).map(ev => {
                const hk = eventBindings[`${ev.key}__hotkey`];
                return (
                  <span key={ev.key} className="px-1.5 py-0.5 rounded text-[9px] bg-[#1677ff]/15 text-[#4a9eff] border border-[#1677ff]/30">
                    {ev.label}{hk ? ` [${hk}]` : ''} → {eventBindings[ev.key]}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {editorOpen && (
        <InteractionEditor
          mode={sub}
          events={events}
          onChange={setEvents}
          onClose={() => setEditorOpen(false)}
          allElements={allElements}
          allElementScripts={allElementScripts}
          el={el}
        />
      )}
    </div>
  );
}

const PRESET_HOTKEYS = [
  'F1','F2','F3','F4','F5',
  'Ctrl+S','Ctrl+D','Ctrl+Z',
  'Space','Esc',
];

const CONTAINER_SUBTYPES = ['trigger-tabs','select-dropdown','select-radio','select-checkbox','trigger-pager','marquee-text','carousel-list','basic-list'];
const CONTAINER_SUBTYPE_LABEL: Record<string, string> = {
  'trigger-tabs': '标签页', 'select-dropdown': '下拉选择器', 'select-radio': '单选组',
  'select-checkbox': '多选组', 'trigger-pager': '分页器', 'marquee-text': '弹幕文字',
  'carousel-list': '轮播列表', 'basic-list': '基础列表',
};
const SAMPLE_CHILD_OBJECTS: Record<string, string[]> = {
  'trigger-tabs': ['选项卡1','选项卡2','选项卡3'],
  'select-dropdown': ['选项A','选项B','选项C','选项D'],
  'select-radio': ['单选项1','单选项2','单选项3'],
  'select-checkbox': ['复选项1','复选项2','复选项3'],
  'trigger-pager': ['首页','上一页','下一页','末页'],
  'marquee-text': ['内容片段1','内容片段2'],
  'carousel-list': ['列表项1','列表项2','列表项3'],
  'basic-list': ['行1','行2','行3'],
};

interface IxAction { id: string; type: string; }
interface IxEventState { trigger: string; category: 'mouse'|'keyboard'; hotkey?: string; childObjectId?: string; actions: IxAction[]; activeActionId: string; }

function InteractionEditor({ mode, events, onChange, onClose, allElements, allElementScripts, el }: {
  mode: 'interaction' | 'basic' | 'advanced';
  events: { id: string; name: string }[];
  onChange: (e: { id: string; name: string }[]) => void;
  onClose: () => void;
  allElements?: Array<{ id: string; name: string }>;
  allElementScripts?: Record<string, string>;
  el?: CanvasElement;
}) {
  const [selectedEvt, setSelectedEvt] = useState<string | null>(events[0]?.id || null);
  const [animType, setAnimType] = useState('渐显');
  const [selectedScriptIds, setSelectedScriptIds] = useState<string[]>([]);
  const [eventState, setEventState] = useState<Record<string, IxEventState>>({});
  const [customHotkeys, setCustomHotkeys] = useState<string[]>([]);
  const [hotkeyEditing, setHotkeyEditing] = useState(false);
  const [hotkeyInput, setHotkeyInput] = useState('');
  const [hotkeyError, setHotkeyError] = useState<string | null>(null);

  const mouseTriggers = ['单击', '双击', '鼠标移入', '鼠标移出', '请求数据（控件数据更新）', '定时执行'];
  const isContainerEl = !!(el?.subtype && CONTAINER_SUBTYPES.includes(el.subtype));
  const childObjects = isContainerEl ? (SAMPLE_CHILD_OBJECTS[el!.subtype!] || []) : [];
  const actions = ['显示', '隐藏', '显隐切换', '设置动画', '变换动画', '清��动画', '弹窗显示', '滤镜', '跳转大屏页面', '跳转新地址', '请求数据', '更新组件样式', '重新渲染组件', '聚焦3D组件视角', '播放帧动画', '暂停帧动画', '绑定脚本'];
  const animTypes = ['渐显', '向右进入', '向左进入', '向上进入', '向下进入', '向右长距离进入'];

  const ensureState = (id: string): IxEventState => {
    if (eventState[id]) return eventState[id];
    const init: IxEventState = {
      trigger: '单击', category: 'mouse',
      actions: [{ id: 'a_' + Math.random().toString(36).slice(2,8), type: '显示' }],
      activeActionId: '',
    };
    init.activeActionId = init.actions[0].id;
    setEventState(s => ({ ...s, [id]: init }));
    return init;
  };

  const cur = selectedEvt ? ensureState(selectedEvt) : null;

  const updateCur = (patch: Partial<IxEventState>) => {
    if (!selectedEvt || !cur) return;
    setEventState(s => ({ ...s, [selectedEvt]: { ...cur, ...patch } }));
  };

  const usedHotkeys = new Set(
    Object.entries(eventState)
      .filter(([id, st]) => id !== selectedEvt && st.category === 'keyboard' && st.hotkey)
      .map(([, st]) => st.hotkey!)
  );

  const addEvent = () => {
    const id = 'ev_' + Math.random().toString(36).slice(2, 8);
    const name = `交互${events.length + 1}-单击`;
    const next = [...events, { id, name }];
    onChange(next);
    setSelectedEvt(id);
  };

  const addAction = () => {
    if (!cur) return;
    const id = 'a_' + Math.random().toString(36).slice(2,8);
    const next = [...cur.actions, { id, type: '显示' }];
    updateCur({ actions: next, activeActionId: id });
  };
  const removeAction = (id: string) => {
    if (!cur) return;
    const next = cur.actions.filter(a => a.id !== id);
    if (next.length === 0) return;
    updateCur({ actions: next, activeActionId: cur.activeActionId === id ? next[0].id : cur.activeActionId });
  };
  const setActionType = (type: string) => {
    if (!cur) return;
    const next = cur.actions.map(a => a.id === cur.activeActionId ? { ...a, type } : a);
    updateCur({ actions: next });
  };

  const activeAction = cur?.actions.find(a => a.id === cur.activeActionId);

  if (mode === 'basic' || mode === 'advanced') {
    return <CodeEventsEditor mode={mode} onClose={onClose} />;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={onClose}>
      <div className="w-[1000px] h-[640px] rounded-lg bg-[#0a1f3e] border border-[#1a3a6e] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="h-10 px-4 flex items-center border-b border-[#1a3a6e]">
          <span className="text-sm text-[#e8f4ff]">交互编辑器</span>
        </div>

        {/* Event tabs */}
        <div className="flex items-center gap-1 px-3 py-1.5 border-b border-[#1a3a6e] overflow-x-auto">
          <span className="text-[11px] text-[#4a6a96] mr-1">事件</span>
          <Zap className="w-3 h-3 text-[#4a9eff] mr-1" />
          {events.map(e => (
            <div key={e.id} onClick={() => setSelectedEvt(e.id)}
              className={`group h-7 px-2 rounded-t flex items-center gap-1.5 cursor-pointer text-xs whitespace-nowrap
                ${selectedEvt === e.id ? 'bg-[#1677ff]/20 text-[#4a9eff] border-t border-x border-[#1677ff]/40' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>
              <span className="truncate max-w-[140px]">{e.name}</span>
              <X className="w-3 h-3 text-[#4a6a96] hover:text-[#ff4d4f]"
                onClick={(ev) => { ev.stopPropagation(); onChange(events.filter(x => x.id !== e.id)); setEventState(s => { const c = {...s}; delete c[e.id]; return c; }); }} />
            </div>
          ))}
          <button onClick={addEvent} className="ml-1 w-6 h-6 rounded bg-[#1677ff]/10 border border-[#1677ff]/30 text-[#4a9eff] flex items-center justify-center">
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {!cur ? (
            <div className="flex-1 flex flex-col items-center justify-center text-[#4a6a96]">
              <FileBox className="w-20 h-20 opacity-40 mb-2" />
              <span className="text-xs mb-3">暂无事件</span>
              <button onClick={addEvent} className="px-4 h-7 rounded text-xs text-white bg-[#1677ff]">新增事件</button>
            </div>
          ) : (
            <>
              {/* Type column */}
              <div className="w-52 border-r border-[#1a3a6e] flex flex-col">
                {isContainerEl && (
                  <div className={`px-3 py-2 border-b space-y-1.5 ${el?.subtype === 'trigger-tabs' ? 'border-[#06b6d4]/30 bg-[#06b6d4]/5' : 'border-[#1a3a6e]'}`}>
                    <div className="flex items-center gap-1">
                      {el?.subtype === 'trigger-tabs' && (
                        <span className="text-[10px] text-[#06b6d4]">▤</span>
                      )}
                      <span className={`text-[10px] ${el?.subtype === 'trigger-tabs' ? 'text-[#06b6d4]' : 'text-[#4a6a96]'}`}>
                        对象
                      </span>
                      <span className={`text-[10px] ${el?.subtype === 'trigger-tabs' ? 'text-[#06b6d4]/70' : 'text-[#4a6a96]'}`}>
                        ({CONTAINER_SUBTYPE_LABEL[el!.subtype!] || '组件'})
                      </span>
                    </div>
                    <select
                      value={cur.childObjectId ?? ''}
                      onChange={(e) => updateCur({ childObjectId: e.target.value })}
                      className={`w-full h-7 rounded px-2 text-[11px] text-[#c8dcf8] bg-[#03142d] outline-none ${el?.subtype === 'trigger-tabs' ? 'border border-[#06b6d4]/40 focus:border-[#06b6d4]' : 'border border-[#1a3a6e] focus:border-[#1677ff]'}`}
                    >
                      <option value="">请选择{el?.subtype === 'trigger-tabs' ? '选项卡' : '对象'}</option>
                      {childObjects.map((o, i) => <option key={i} value={String(i)}>{o}</option>)}
                    </select>
                  </div>
                )}
                <div className="px-3 py-2 text-[11px] text-[#4a6a96] border-b border-[#1a3a6e]">类型</div>
                <div className="flex border-b border-[#1a3a6e]">
                  {(['mouse','keyboard'] as const).map(c => (
                    <button key={c} onClick={() => updateCur({ category: c, trigger: c === 'mouse' ? '单击' : 'keyboard' })}
                      className={`flex-1 h-8 text-xs ${cur.category === c ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}>
                      {c === 'mouse' ? '鼠标' : '键盘'}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto">
                  {cur.category === 'mouse' ? (
                    mouseTriggers.map(t => (
                      <button key={t} onClick={() => updateCur({ trigger: t })}
                        className={`w-full px-3 py-2 text-left text-xs ${cur.trigger === t ? 'bg-[#1677ff]/15 text-[#4a9eff]' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>
                        {t}
                      </button>
                    ))
                  ) : (
                    <div className="px-2 py-2 grid grid-cols-2 gap-1">
                      {[...PRESET_HOTKEYS, ...customHotkeys].map(hk => {
                        const used = usedHotkeys.has(hk);
                        const sel = cur.hotkey === hk;
                        return (
                          <button key={hk} disabled={used} onClick={() => updateCur({ hotkey: hk })}
                            className={`h-7 rounded text-[10px] truncate
                              ${used
                                ? 'bg-[#0a1830] text-[#3a4a66] border border-[#1a3a6e]/40 cursor-not-allowed'
                                : sel
                                  ? 'bg-[#1677ff]/20 text-[#4a9eff] border border-[#1677ff]/50'
                                  : 'bg-[#03142d] text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff]/50'}`}>
                            {hk}
                          </button>
                        );
                      })}
                      {hotkeyEditing ? (
                        <input
                          autoFocus
                          value={hotkeyInput}
                          onChange={(e) => { setHotkeyInput(e.target.value); setHotkeyError(null); }}
                          onBlur={() => {
                            const v = hotkeyInput.trim();
                            if (!v) { setHotkeyEditing(false); setHotkeyInput(''); return; }
                            const allKeys = [...PRESET_HOTKEYS, ...customHotkeys];
                            if (!/^([A-Za-z0-9]+|(?:Ctrl|Shift|Alt|Meta)(?:\+(?:Ctrl|Shift|Alt|Meta))*\+[A-Za-z0-9]+)$/i.test(v)) {
                              setHotkeyError('格式无效'); return;
                            }
                            if (allKeys.includes(v)) { setHotkeyError('快捷键已存在'); return; }
                            setCustomHotkeys(prev => [...prev, v]);
                            updateCur({ hotkey: v });
                            setHotkeyEditing(false); setHotkeyInput(''); setHotkeyError(null);
                          }}
                          placeholder="如 Ctrl+K"
                          className="h-7 col-span-2 rounded px-2 text-[10px] text-[#c8dcf8] bg-[#03142d] border border-[#1677ff]/50 outline-none"
                        />
                      ) : (
                        <button onClick={() => { setHotkeyEditing(true); setHotkeyError(null); }}
                          className="h-7 rounded text-[10px] text-[#4a9eff] bg-[#1677ff]/10 border border-dashed border-[#1677ff]/40 hover:bg-[#1677ff]/20">
                          + 自定义
                        </button>
                      )}
                      {hotkeyError && (
                        <div className="col-span-2 text-[10px] text-[#ff4d4f]">{hotkeyError}</div>
                      )}
                    </div>
                  )}
                </div>
                <div className="border-t border-[#1a3a6e] p-2 space-y-1">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-[#4a6a96]">自定义条件判断</span>
                    <Info className="w-3 h-3 text-[#4a6a96]" />
                  </div>
                  <button className="w-full h-6 rounded text-[10px] text-[#4a9eff] border border-[#1677ff]/30 bg-[#1677ff]/10">弹窗编辑</button>
                  <pre className="text-[10px] text-[#c8dcf8] bg-[#03142d] border border-[#1a3a6e] rounded p-1.5 leading-4 min-h-[80px]">
{`async filter (dataset, eventData) {
  return true
}`}
                  </pre>
                </div>
              </div>

              {/* Action column */}
              <div className="flex-1 flex flex-col min-w-0">
                <div className="px-3 py-1.5 flex items-center gap-1 border-b border-[#1a3a6e] overflow-x-auto">
                  <span className="text-[11px] text-[#4a6a96] mr-1">动作</span>
                  <Zap className="w-3 h-3 text-[#4a9eff] mr-1" />
                  {cur.actions.map((a, i) => (
                    <div key={a.id} onClick={() => updateCur({ activeActionId: a.id })}
                      className={`h-7 px-2 rounded-t flex items-center gap-1.5 cursor-pointer text-xs whitespace-nowrap
                        ${cur.activeActionId === a.id ? 'bg-[#1677ff]/20 text-[#4a9eff] border-t border-x border-[#1677ff]/40' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>
                      <span>动作{i+1}-{a.type}</span>
                      {cur.actions.length > 1 && (
                        <X className="w-3 h-3 text-[#4a6a96] hover:text-[#ff4d4f]"
                          onClick={(ev) => { ev.stopPropagation(); removeAction(a.id); }} />
                      )}
                    </div>
                  ))}
                  <button onClick={addAction} className="ml-1 w-6 h-6 rounded bg-[#1677ff]/10 border border-[#1677ff]/30 text-[#4a9eff] flex items-center justify-center">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex-1 flex overflow-hidden">
                  <div className="w-32 border-r border-[#1a3a6e] flex flex-col">
                    <div className="px-2 py-1.5 flex items-center gap-1 border-b border-[#1a3a6e]">
                      <span className="text-[10px] text-[#4a6a96]">执行动作</span>
                      <Search className="w-3 h-3 text-[#4a6a96] ml-auto" />
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      {actions.map(a => (
                        <button key={a} onClick={() => setActionType(a)}
                          className={`w-full px-2 py-1.5 text-left text-xs ${activeAction?.type === a ? 'bg-[#1677ff]/15 text-[#4a9eff]' : 'text-[#c8dcf8] hover:bg-[#03142d]'}`}>{a}</button>
                      ))}
                    </div>
                  </div>
                  <div className="flex-1 p-3 space-y-3 overflow-y-auto">
                    {activeAction && (() => {
                      const action = activeAction.type;
                      if (action === '绑定脚本') {
                        const flatScripts = (allElements ?? []).flatMap(el => {
                          const fns = parseFunctionNames(allElementScripts?.[el.id] ?? '');
                          return fns.map(fn => ({ key: `${el.id}::${fn}`, elName: el.name, fn }));
                        });
                        return (
                          <div className="space-y-2 rounded bg-[#f97316]/5 border border-[#f97316]/20 p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <Code2 className="w-3.5 h-3.5 text-[#f97316]" />
                                <span className="text-xs text-[#f97316]">选择脚本（可多选）</span>
                              </div>
                              <span className="text-[10px] text-[#4a6a96]">已选 {selectedScriptIds.length}</span>
                            </div>
                            {flatScripts.length === 0 ? (
                              <div className="px-2 py-3 rounded bg-[#03142d] border border-[#1a3a6e] text-[10px] text-[#4a6a96] text-center">
                                暂无脚本，请先在「脚本」tab 编写后使用
                              </div>
                            ) : (
                              <div className="space-y-1 max-h-56 overflow-y-auto">
                                {flatScripts.map((s, i) => {
                                  const checked = selectedScriptIds.includes(s.key);
                                  return (
                                    <label key={s.key}
                                      className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer border ${checked ? 'bg-[#f97316]/10 border-[#f97316]/40' : 'bg-[#03142d] border-[#1a3a6e] hover:border-[#f97316]/30'}`}>
                                      <input type="checkbox" checked={checked}
                                        onChange={() => setSelectedScriptIds(prev => checked ? prev.filter(k => k !== s.key) : [...prev, s.key])}
                                        className="accent-[#f97316] w-3 h-3" />
                                      <span className="text-[11px] text-[#f97316]">脚本{i + 1}</span>
                                      <span className="text-[11px] text-[#e8f4ff] truncate">{s.fn}()</span>
                                      <span className="text-[10px] text-[#4a6a96] ml-auto truncate">{s.elName}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }
                      const single = ['弹窗显示', '更新组件样式'].includes(action);
                      const none = ['跳转大屏页面', '跳转新地址', '播放帧动画', '暂停帧动画'].includes(action);
                      return (
                        <>
                          {!none && (
                            <div>
                              <div className="text-[11px] text-[#4a6a96] mb-1">{single ? '选择目标组件（单选）' : '多选关联组件（支持选择常显页面内容）'}</div>
                              <select className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
                                <option>请选择</option>
                              </select>
                            </div>
                          )}
                          <ActionConfig action={action} animType={animType} setAnimType={setAnimType} animTypes={animTypes} />
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="h-12 px-4 flex items-center border-t border-[#1a3a6e]">
          <div className="flex items-center gap-2 text-[11px] text-[#4a6a96]">
            <Info className="w-3 h-3" />说明 请在预览页面查看结果
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff]">取消</button>
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-white bg-[#1677ff]">确认</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CodeEventsEditor({ mode, onClose }: { mode: 'basic' | 'advanced'; onClose: () => void }) {
  const basicTabs = [
    { k: 'click', label: '单击-click', sig: 'click(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
    { k: 'dblclick', label: '双击-dblclick', sig: 'dblclick(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
    { k: 'mouseenter', label: '鼠标移入-mouseenter', sig: 'mouseenter(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
    { k: 'mouseleave', label: '鼠标移出-mouseleave', sig: 'mouseleave(mouseEvent, components)', hint: '提示：ECharts 组件含括数据鼠标事件' },
  ];
  const advTabs = [
    { k: 'mounted', label: '渲染之后 -vnodeMounted', sig: 'vnodeMounted(e, components, echarts, node_modules)', hint: '提示：此时操作 DOM 已被挂载' },
    { k: 'before', label: '渲染之前 -vnodeBeforeMount', sig: 'vnodeBeforeMount(e, components, echarts, node_modules)', hint: '提示：此时操作 DOM 未被挂载' },
  ];
  const tabs = mode === 'basic' ? basicTabs : advTabs;
  const [active, setActive] = useState(tabs[0].k);
  const [side, setSide] = useState<'result' | 'vars' | 'cases'>('result');
  const cur = tabs.find(t => t.k === active)!;

  const cases = [
    { title: '案例1：图表点击事件' }, { title: '案例2：自定义tooltip' },
    { title: '案例3：交互高亮' }, { title: '案例4：联动其它图表' },
    { title: '案例5：动态更新数据' }, { title: '案例6：设置文字依次点击事件' },
    { title: '案例7：修改图表 tooltip' },
  ];
  const expandedCase = '案例8：添加【轮播列表】样式';
  const sampleCode = `const scoped = this.subTree.scopeId
function loadStyleString(css) {
  let style = document.createElement('style')
  style.type = 'text/css'
  style.appendChild(document.createTextNode(css))
  let head = document.getElementsByTagName('head')[0]
  head.appendChild(style)
}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={onClose}>
      <div className="w-[1100px] h-[640px] rounded-lg bg-[#0a1f3e] border border-[#1a3a6e] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="h-10 px-4 flex items-center border-b border-[#1a3a6e]">
          <span className="text-sm text-[#e8f4ff]">{mode === 'basic' ? '基础事件编辑器' : '高级事件编辑器'}</span>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 border-r border-[#1a3a6e]">
            <div className="flex items-center gap-1 px-2 pt-2 border-b border-[#1a3a6e]">
              {tabs.map(t => (
                <button key={t.k} onClick={() => setActive(t.k)}
                  className={`px-3 h-7 text-xs rounded-t border-b-2 ${active === t.k ? 'text-[#4a9eff] border-[#1677ff] bg-[#1677ff]/10' : 'text-[#8ba8c8] border-transparent hover:text-[#c8dcf8]'}`}>
                  {t.label}
                </button>
              ))}
              <span className="ml-auto text-[11px] text-[#faad14] pr-2">{cur.hint}</span>
            </div>
            <div className="flex-1 overflow-auto bg-[#03142d] p-3 font-mono text-[11px] leading-5">
              <div className="text-[#a855f7]">async function <span className="text-[#4a9eff]">{cur.sig.split('(')[0]}</span>({cur.sig.split('(')[1]} {'{'}</div>
              <div className="text-[#c8dcf8] pl-4">&nbsp;</div>
              <div className="text-[#c8dcf8]">{'}'}</div>
            </div>
          </div>

          <div className="w-[300px] flex flex-col">
            <div className="flex items-center border-b border-[#1a3a6e]">
              <button onClick={() => setSide('result')} className={`flex-1 h-8 text-xs ${side === 'result' ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8]'}`}>验证结果</button>
              <button onClick={() => setSide('vars')} className={`flex-1 h-8 text-xs ${side === 'vars' ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8]'}`}>变量说明</button>
              {mode === 'advanced' && (
                <button onClick={() => setSide('cases')} className={`flex-1 h-8 text-xs ${side === 'cases' ? 'text-[#4a9eff] bg-[#1677ff]/10 border-b-2 border-[#1677ff]' : 'text-[#8ba8c8]'}`}>介绍案例</button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[11px] text-[#c8dcf8]">
              {side === 'result' && (
                <>
                  {['错误函数', '错误信息', '堆栈信息'].map(l => (
                    <div key={l}>
                      <button className="flex items-center gap-1 text-[#c8dcf8]">{l} <ChevronDown className="w-3 h-3" /></button>
                      <div className="mt-1 px-2 py-1.5 rounded bg-[#03142d] border border-[#1a3a6e] text-[#4a6a96]">暂无</div>
                    </div>
                  ))}
                </>
              )}
              {side === 'vars' && (
                <div className="space-y-2 text-[#8ba8c8]">
                  <div><span className="text-[#4a9eff]">mouseEvent</span>：鼠标事件对象</div>
                  <div><span className="text-[#4a9eff]">components</span>：当前组件实例数组</div>
                  {mode === 'advanced' && <>
                    <div><span className="text-[#4a9eff]">echarts</span>：ECharts 实例引用</div>
                    <div><span className="text-[#4a9eff]">node_modules</span>：可用第三方依赖集合</div>
                  </>}
                </div>
              )}
              {side === 'cases' && mode === 'advanced' && (
                <div className="space-y-1">
                  {cases.map(c => (
                    <button key={c.title} className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-[#1677ff]/10 text-[#c8dcf8]">
                      <span>{c.title}</span><ChevronDown className="w-3 h-3 -rotate-90" />
                    </button>
                  ))}
                  <div className="rounded border border-[#1677ff]/30 bg-[#1677ff]/5">
                    <button className="w-full flex items-center justify-between px-2 py-1.5 text-[#4a9eff]">
                      <span>{expandedCase}</span><ChevronDown className="w-3 h-3" />
                    </button>
                    <div className="px-2 pb-2 text-[10px] text-[#8ba8c8]">
                      <div className="mb-1">通过样式控制实现轮播效果</div>
                      <pre className="bg-[#03142d] border border-[#1a3a6e] rounded p-2 leading-4 whitespace-pre-wrap break-words text-[#c8dcf8]">{sampleCode}</pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="h-12 px-4 flex items-center border-t border-[#1a3a6e]">
          <div className="flex items-center gap-2 text-[11px] text-[#4a6a96]">
            <Info className="w-3 h-3" />
            {mode === 'basic' ? '说明 编写方式同正常 JavaScript 写法' : '说明 通过提供的参数可为图表增加定制化的tooltip、交互事件等等'}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-[#c8dcf8] border border-[#1a3a6e] hover:border-[#1677ff]">取消</button>
            <button onClick={onClose} className="px-4 h-7 rounded text-xs text-white bg-[#1677ff]">保存</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionConfig({ action, animType, setAnimType, animTypes }: { action: string; animType: string; setAnimType: (s: string) => void; animTypes: string[] }) {
  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex items-center gap-2">
      <span className="text-[11px] text-[#c8dcf8] w-16 shrink-0">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
  const Sel = ({ value, onChange, opts }: { value?: string; onChange?: (v: string) => void; opts: string[] }) => (
    <select value={value} onChange={e => onChange?.(e.target.value)}
      className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none">
      {opts.map(o => <option key={o}>{o}</option>)}
    </select>
  );
  const Num = ({ v, suffix }: { v: number; suffix?: string }) => (
    <div className="relative">
      <input type="number" defaultValue={v} className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none" />
      {suffix && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{suffix}</span>}
    </div>
  );
  const Chk = ({ defaultChecked }: { defaultChecked?: boolean }) => (
    <label className="flex items-center gap-1 text-[11px] text-[#c8dcf8]">
      <input type="checkbox" defaultChecked={defaultChecked} className="accent-[#1677ff]" />启用
    </label>
  );
  const curves = ['匀速', '缓入', '缓出', '缓入缓出'];

  if (action === '显示') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">显示配置</div>
      <Row label="动画应用"><Chk defaultChecked /></Row>
      <Row label="动画类型"><Sel value={animType} onChange={setAnimType} opts={animTypes} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '隐藏') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">隐藏配置</div>
      <Row label="动画应用"><Chk defaultChecked /></Row>
      <Row label="动画类型"><Sel opts={['渐隐', '向左退出', '向右退出', '向上退出', '向下退出']} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '显隐切换') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">显隐切换配置</div>
      <Row label="动画应用"><Chk defaultChecked /></Row>
      <Row label="进入动画"><Sel opts={animTypes} /></Row>
      <Row label="离开动画"><Sel opts={['渐隐', '向左退出', '向右退出']} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '设置动画') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">设置动画配置</div>
      <Row label="循环播放"><Chk /></Row>
      <Row label="动画类型"><Sel opts={['渐隐渐显', '心跳', '抖动', '弹跳', '旋转']} /></Row>
      <Row label="交替方向"><Sel opts={['默认', '正向', '反向', '交替']} /></Row>
      <Row label="动画曲线"><Sel opts={curves} /></Row>
      <Row label="动画时长"><Num v={0.5} suffix="秒" /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '变换动画') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">变换动画配置</div>
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2"><span className="text-[11px] text-[#c8dcf8]">循环更新</span><Chk /></div>
        <div className="flex items-center gap-2"><span className="text-[11px] text-[#c8dcf8]">来回展示</span><Chk /></div>
        <div className="flex items-center gap-2"><span className="text-[11px] text-[#c8dcf8]">延迟</span><div className="w-20"><Num v={0} suffix="秒" /></div></div>
      </div>
      <div className="flex items-center gap-2 pt-2">
        <span className="text-[11px] text-[#c8dcf8]">变换列表</span>
        <button className="w-5 h-5 rounded bg-[#1677ff]/10 border border-[#1677ff]/30 text-[#4a9eff] flex items-center justify-center"><Plus className="w-3 h-3" /></button>
      </div>
    </>;
  }
  if (action === '清除动画') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">清除动画配置</div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '弹窗显示') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">弹窗显示配置</div>
      <div className="text-[11px] text-[#c8dcf8]">全局样式 Class：<span className="text-[#4a9eff]">.go-popover-box</span></div>
      <Row label="弹出位置"><Sel opts={['自动', '上方', '下方', '左侧', '右侧']} /></Row>
      <Row label="背景色">
        <div className="flex items-center gap-1 px-2 h-7 rounded bg-[#03142d] border border-[#1a3a6e]">
          <div className="w-4 h-4 rounded" style={{ background: 'rgba(72,72,78,1)' }} />
          <span className="text-[11px] text-[#e8f4ff]">rgba(72, 72, 78, 1)</span>
        </div>
      </Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '滤镜') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">滤镜配置</div>
      <div className="flex items-start gap-2">
        <span className="text-[11px] text-[#c8dcf8] w-16 shrink-0 pt-1">设置</span>
        <div className="flex-1 space-y-2">
          <input type="range" min={0} max={360} defaultValue={0} className="w-full"
            style={{ background: 'linear-gradient(90deg,#06b6d4,#3b82f6,#a855f7,#ec4899,#ef4444,#f59e0b,#eab308,#22c55e,#06b6d4)', borderRadius: 4, height: 6, appearance: 'none' }} />
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-[#8ba8c8]">色相：0deg</span>
            <span className="text-[10px] text-[#8ba8c8]">底色</span>
            <div className="w-5 h-4 rounded bg-[#1677ff] border border-[#1a3a6e]" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['饱和度', '对比度', '亮度'].map(l => (
              <div key={l} className="space-y-1">
                <input type="range" min={0} max={200} defaultValue={100} className="w-full accent-[#1677ff]" />
                <div className="flex items-center border border-[#1a3a6e] rounded h-6 bg-[#03142d]">
                  <input type="number" defaultValue={1} className="flex-1 w-0 bg-transparent text-[11px] text-center text-[#e8f4ff] outline-none" />
                  <button className="px-1 text-[#8ba8c8] text-[11px]">−</button>
                  <button className="px-1 text-[#8ba8c8] text-[11px]">+</button>
                </div>
                <div className="text-[10px] text-[#8ba8c8] text-center">{l}：100%</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '跳转大屏页面') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">跳转大屏页面配置</div>
      <Row label="选择大屏"><Sel opts={['请选择大屏', '大屏1', '大屏2']} /></Row>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '跳转新地址') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">跳转新地址配置</div>
      <div className="flex items-start gap-2">
        <span className="text-[11px] text-[#c8dcf8] w-16 shrink-0 pt-1">链接地址</span>
        <textarea rows={3} placeholder="请输入内容" className="flex-1 px-2 py-1 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none resize-none" />
      </div>
      <div className="flex items-center gap-2 pl-[72px]">
        <label className="flex items-center gap-1 text-[11px] text-[#c8dcf8]">
          <input type="checkbox" defaultChecked className="accent-[#1677ff]" />打开新页面
        </label>
      </div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '请求数据' || action === '重新渲染组件') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">{action}配置</div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '更新组件样式') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">更新组件样式配置</div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  if (action === '聚焦3D组件视角' || action === '播放帧动画' || action === '暂停帧动画') {
    return <>
      <div className="text-[11px] text-[#4a6a96]">{action}配置</div>
      <Row label="延迟"><Num v={0} suffix="秒" /></Row>
    </>;
  }
  return <>
    <div className="text-[11px] text-[#4a6a96]">{action}配置</div>
    <Row label="延迟"><Num v={0} suffix="秒" /></Row>
  </>;
}

function UnitInput({ v, unit, on, wide }: { v: number; unit: string; on: (n: number) => void; wide?: boolean }) {
  return (
    <div className="relative">
      <input type="number" value={v} onChange={e => on(Number(e.target.value))}
        className={`w-full px-2 ${wide ? 'pr-6' : 'pr-5'} h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]`} />
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-[#4a6a96]">{unit}</span>
    </div>
  );
}

function NumStepper({ v, on }: { v: number; on: (n: number) => void }) {
  return (
    <div className="flex items-center border border-[#1a3a6e] rounded h-7 bg-[#03142d]">
      <button onClick={() => on(Math.max(0, v - 1))} className="px-1.5 h-full text-[#8ba8c8] hover:text-[#4a9eff]">−</button>
      <input type="number" value={v} onChange={e => on(Number(e.target.value))}
        className="w-10 h-full bg-transparent text-xs text-center text-[#e8f4ff] outline-none" />
      <button onClick={() => on(v + 1)} className="px-1.5 h-full text-[#8ba8c8] hover:text-[#4a9eff]">+</button>
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)}
      className={`relative w-9 h-5 rounded-full transition-all ${on ? 'bg-[#1677ff]' : 'bg-[#1a3a6e]'}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${on ? 'left-4' : 'left-0.5'}`} />
    </button>
  );
}

function RowField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-[11px] text-[#4a6a96] w-12 shrink-0 pt-1.5">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

function SliderField({ label, min, max, step, v, on }: { label: string; min: number; max: number; step?: number; v: number; on: (n: number) => void }) {
  return (
    <div>
      <input type="range" min={min} max={max} step={step || 1} value={v} onChange={e => on(Number(e.target.value))} className="w-full accent-[#1677ff]" />
      <div className="flex items-center mt-1">
        <NumStepper v={v} on={on} />
      </div>
      <div className="text-[10px] text-[#4a6a96] mt-0.5 text-center">{label}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-2">
      <div className="text-[11px] text-[#8ba8c8] mb-1">{label}</div>
      {children}
    </div>
  );
}

function NumInput({ v, on }: { v: number; on: (n: number) => void }) {
  return (
    <input type="number" value={v} onChange={e => on(Number(e.target.value))}
      className="w-full px-2 h-7 rounded text-xs bg-[#03142d] border border-[#1a3a6e] text-[#e8f4ff] outline-none focus:border-[#1677ff]" />
  );
}

// ──────────────────────────────────────────────────────────────
// Chart Sidebar Thumbnail — distinct per chart name
// ──────────────────────────────────────────────────────────────
function ComponentTile({ item, onSidebarDragStart }: {
  item: { name: string; subtype: string };
  onSidebarDragStart: (e: React.DragEvent, payload: any) => void;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="text-[9px] text-[#8ba8c8] truncate text-center">{item.name}</div>
      <div
        draggable
        onDragStart={(e) => onSidebarDragStart(e, { type: 'text', name: item.name, subtype: item.subtype })}
        className="aspect-[4/3] rounded border border-[#1a3a6e] bg-[#0a1f3e] flex items-center justify-center cursor-grab hover:border-[#1677ff] hover:bg-[#1677ff]/10 transition-all overflow-hidden"
        title={item.name}
      >
        <SubtypeTileGlyph subtype={item.subtype} />
      </div>
    </div>
  );
}

function SubtypeTileGlyph({ subtype }: { subtype: string }) {
  const c = '#4a9eff';
  if (subtype === 'plain-text') return <span className="text-[10px]" style={{ color: c }}>Aa 文本</span>;
  if (subtype === 'gradient-text') return <span className="text-[11px]" style={{ background: 'linear-gradient(90deg,#4a9eff,#a855f7,#22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>渐变 Aa</span>;
  if (subtype === 'marquee-text') return <span className="text-[10px] text-[#22d3ee]">��� 弹幕</span>;
  if (subtype === 'info-combo') return <span className="text-[10px] text-[#c8dcf8]">📊 组合</span>;
  if (subtype === 'carousel-list') return <span className="text-[10px] text-[#4a9eff]">⇆ 轮播</span>;
  if (subtype === 'basic-list') return <span className="text-[10px] text-[#c8dcf8]">≡ 列表</span>;
  if (subtype.startsWith('input-')) return <span className="text-[10px] text-[#c8dcf8]">▭ 输入</span>;
  if (subtype === 'select-dropdown') return <span className="text-[10px] text-[#c8dcf8]">▼ 下拉</span>;
  if (subtype === 'select-radio') return <span className="text-[10px] text-[#c8dcf8]">◉ 单选</span>;
  if (subtype === 'select-checkbox') return <span className="text-[10px] text-[#c8dcf8]">☑ 多选</span>;
  if (subtype === 'select-switch') return <span className="text-[10px] text-[#c8dcf8]">⏻ 开关</span>;
  if (subtype === 'select-slider') return <span className="text-[10px] text-[#c8dcf8]">━●━ 滑块</span>;
  if (subtype === 'trigger-tabs') return <span className="text-[10px] text-[#c8dcf8]">▤ 标签</span>;
  if (subtype === 'trigger-pager') return <span className="text-[10px] text-[#c8dcf8]">‹ 1 ›</span>;
  if (subtype === 'trigger-button') return <span className="text-[10px] text-white px-2 py-0.5 rounded bg-[#1677ff]">按钮</span>;
  if (subtype === 'display-label') return <span className="text-[10px] text-[#c8dcf8]">🏷 标签</span>;
  if (subtype === 'display-flipper') return <span className="text-[10px] text-[#4a9eff] font-mono">0|1|2</span>;
  if (subtype === 'display-progress') return <div className="w-3/4 h-1.5 rounded-full bg-[#03142d]"><div className="h-full rounded-full bg-gradient-to-r from-[#1677ff] to-[#4a9eff]" style={{ width: '60%' }} /></div>;
  return <span className="text-[10px] text-[#8ba8c8]">{subtype}</span>;
}

function ChartSidebarThumb({ name }: { name: string }) {
  const n = name;

  // Bar charts
  if (n.includes('柱状') || n.includes('横向')) {
    const bars = [40, 65, 30, 80, 55, 70];
    const isH = n.includes('横向');
    return (
      <div className="flex-1 flex gap-px px-0.5 items-end">
        {isH
          ? <div className="flex-1 flex flex-col justify-around gap-px py-0.5">
              {bars.map((w, i) => (
                <div key={i} className="h-2 rounded-r-sm bg-gradient-to-r from-[#1677ff] to-[#4a9eff]" style={{ width: `${w}%` }} />
              ))}
            </div>
          : bars.map((h, i) => (
              <div key={i} className="flex-1 rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${h}%` }} />
            ))
        }
      </div>
    );
  }

  // Line / Area / Smooth
  if (n.includes('折线') || n.includes('平滑') || n.includes('面积')) {
    const pts = [70, 45, 60, 30, 80, 55, 75, 40];
    const w = 60; const h = 34;
    const xs = pts.map((_, i) => (i / (pts.length - 1)) * w);
    const ys = pts.map(p => h - (p / 100) * h);
    const polyline = xs.map((x, i) => `${x},${ys[i]}`).join(' ');
    const area = `${xs[0]},${h} ${polyline} ${xs[xs.length - 1]},${h}`;
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          {n.includes('面积') && <polygon points={area} fill="url(#aGrad)" />}
          <polyline points={polyline} fill="none" stroke="#4a9eff" strokeWidth="1.5" strokeLinejoin="round" />
          <defs>
            <linearGradient id="aGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1677ff" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1677ff" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  }

  // Pie / Rose / Donut
  if (n.includes('饼图') || n.includes('玫瑰') || n.includes('环形')) {
    const colors = ['#1677ff', '#06b6d4', '#a855f7', '#22c55e'];
    const slices = [0.35, 0.25, 0.22, 0.18];
    let start = -Math.PI / 2;
    const cx = 20, cy = 18, r = n.includes('环形') ? 12 : 14;
    const paths = slices.map((s, i) => {
      const end = start + s * 2 * Math.PI;
      const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
      const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
      const lg = s > 0.5 ? 1 : 0;
      const d = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${lg},1 ${x2},${y2} Z`;
      start = end;
      return <path key={i} d={d} fill={colors[i]} opacity="0.85" />;
    });
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="40" height="36" viewBox="0 0 40 36">
          {paths}
          {n.includes('环形') && <circle cx={cx} cy={cy} r={6} fill="#0a1f3e" />}
        </svg>
      </div>
    );
  }

  // Scatter
  if (n === '散点图') {
    const dots = [[10,25],[22,12],[35,28],[18,8],[45,18],[30,5],[40,30],[15,20]];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          {dots.map(([x,y],i) => <circle key={i} cx={x} cy={y} r="2.5" fill="#4a9eff" opacity="0.8" />)}
        </svg>
      </div>
    );
  }

  // Bubble
  if (n === '气泡图') {
    const bubbles = [[12,18,6],[28,10,9],[45,22,5],[20,28,7],[38,8,4]];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          {bubbles.map(([x,y,r],i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#4a9eff" opacity="0.5" stroke="#4a9eff" strokeWidth="1" />
          ))}
        </svg>
      </div>
    );
  }

  // Landmark / 地标图
  if (n === '地标图') {
    return (
      <div className="flex-1 flex items-center justify-center relative">
        <svg width="60" height="36" viewBox="0 0 60 36">
          <rect width="60" height="36" rx="2" fill="#0a2040" />
          {/* simple grid lines */}
          {[10,20,30,40,50].map(x => <line key={x} x1={x} y1={0} x2={x} y2={36} stroke="#1a3a6e" strokeWidth="0.5" />)}
          {[9,18,27].map(y => <line key={y} x1={0} y1={y} x2={60} y2={y} stroke="#1a3a6e" strokeWidth="0.5" />)}
          {/* location pins */}
          {[[15,20],[35,12],[48,24],[22,8]].map(([x,y],i) => (
            <g key={i} transform={`translate(${x},${y})`}>
              <path d="M0-5 C-3-5,-4-1,-4,1 A4,4 0 0,0 4,1 C4,-1,3,-5,0,-5Z" fill={i===0?'#1677ff':'#06b6d4'} />
              <circle cx={0} cy={1} r="1.5" fill="#0a1f3e" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // Heatmap / 热力图
  if (n === '热力图') {
    const heatData = [
      [0,0,0.2],[1,0,0.7],[2,0,0.4],[3,0,0.9],[4,0,0.5],
      [0,1,0.8],[1,1,0.3],[2,1,1.0],[3,1,0.6],[4,1,0.2],
      [0,2,0.5],[1,2,0.9],[2,2,0.4],[3,2,0.7],[4,2,0.3],
    ];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="55" height="30" viewBox="0 0 55 30">
          {heatData.map(([col, row, v], i) => {
            const r = Math.round(22 + v * 220);
            const g = Math.round(114 - v * 90);
            const b = Math.round(255 - v * 200);
            return <rect key={i} x={col*11} y={row*10} width={10} height={9} rx="1" fill={`rgb(${r},${g},${b})`} opacity="0.85" />;
          })}
        </svg>
      </div>
    );
  }

  // Region / 区域图 (choropleth-style)
  if (n === '区域图') {
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="56" height="34" viewBox="0 0 56 34">
          <rect width="56" height="34" rx="2" fill="#0a2040" />
          <path d="M4,8 L20,4 L34,10 L28,20 L14,22 Z" fill="#1677ff" opacity="0.7" />
          <path d="M28,20 L34,10 L50,14 L48,28 L32,30 Z" fill="#06b6d4" opacity="0.6" />
          <path d="M4,8 L14,22 L10,30 L2,26 Z" fill="#a855f7" opacity="0.5" />
          <path d="M14,22 L28,20 L32,30 L10,30 Z" fill="#22c55e" opacity="0.5" />
        </svg>
      </div>
    );
  }

  // Track / 轨迹图
  if (n === '轨迹图') {
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="34" viewBox="0 0 60 34">
          <rect width="60" height="34" rx="2" fill="#0a2040" />
          <polyline points="5,28 12,18 22,22 30,10 40,15 52,6" fill="none" stroke="#4a9eff" strokeWidth="1.5" strokeLinejoin="round" strokeDasharray="3,1.5" />
          {[[5,28],[12,18],[22,22],[30,10],[40,15],[52,6]].map(([x,y],i) => (
            <circle key={i} cx={x} cy={y} r={i===5?3:2} fill={i===5?'#22c55e':'#4a9eff'} />
          ))}
        </svg>
      </div>
    );
  }

  // Relation / 关系图
  if (n === '关系图') {
    const nodes = [[30,18],[12,10],[48,10],[10,28],[50,28],[30,4]];
    const edges = [[0,1],[0,2],[0,3],[0,4],[0,5],[1,3],[2,4]];
    return (
      <div className="flex-1 flex items-center justify-center">
        <svg width="60" height="36" viewBox="0 0 60 36">
          {edges.map(([a,b],i) => (
            <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]}
              stroke="#1677ff" strokeWidth="0.8" opacity="0.5" />
          ))}
          {nodes.map(([x,y],i) => (
            <circle key={i} cx={x} cy={y} r={i===0?4:2.5}
              fill={i===0?'#1677ff':i<3?'#06b6d4':'#a855f7'} />
          ))}
        </svg>
      </div>
    );
  }

  // Default bar
  return (
    <div className="flex-1 flex items-end gap-px px-0.5">
      {[40, 60, 30, 80, 55, 70, 45].map((h, i) => (
        <div key={i} className="flex-1 rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Canvas Chart Visualization — distinct per chart name
// ──────────────────────────────────────────────────────────────
function CanvasChartViz({ name }: { name: string }) {
  const n = name;

  if (n.includes('横向')) {
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 flex flex-col justify-around gap-1">
          {[55, 80, 40, 90, 65, 70].map((w, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div className="text-[9px] text-[#4a6a96] w-4 shrink-0">{['A','B','C','D','E','F'][i]}</div>
              <div className="flex-1 h-3 rounded-sm bg-[#03142d] overflow-hidden">
                <div className="h-full rounded-sm bg-gradient-to-r from-[#1677ff] to-[#4a9eff]" style={{ width: `${w}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (n.includes('柱状')) {
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 flex items-end gap-1">
          {(n.includes('堆叠')
            ? [[40,20],[30,35],[55,15],[70,10],[45,30],[60,20],[35,25],[50,15]]
            : [40, 65, 35, 80, 55, 75, 45, 90]
          ).map((v, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end gap-px" style={{ height: '100%' }}>
              {Array.isArray(v)
                ? <>
                    <div className="rounded-sm bg-gradient-to-t from-[#06b6d4] to-[#22c55e]" style={{ height: `${v[1]}%` }} />
                    <div className="rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${v[0]}%` }} />
                  </>
                : <div className="rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${v}%` }} />
              }
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (n.includes('折线') || n.includes('平滑') || n.includes('面积')) {
    const pts = [55, 70, 40, 85, 60, 75, 45, 90, 65, 50];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
            <defs>
              <linearGradient id="lcg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1677ff" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#1677ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {n.includes('面积') && (
              <polygon
                points={`0,100 ${pts.map((v,i) => `${(i/(pts.length-1))*100},${100-v}`).join(' ')} 100,100`}
                fill="url(#lcg)"
              />
            )}
            <polyline
              points={pts.map((v,i) => `${(i/(pts.length-1))*100},${100-v}`).join(' ')}
              fill="none" stroke="#4a9eff" strokeWidth="2" strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (n.includes('饼图') || n.includes('玫瑰') || n.includes('环形')) {
    const colors = ['#1677ff','#06b6d4','#a855f7','#22c55e','#faad14'];
    const slices = [0.32, 0.22, 0.18, 0.16, 0.12];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 flex items-center justify-center gap-3">
          <svg viewBox="0 0 100 100" className="h-full max-h-24 w-auto">
            {(() => {
              let start = -Math.PI / 2;
              const cx = 50, cy = 50, r = n.includes('环形') ? 36 : 42;
              return slices.map((s, i) => {
                const end = start + s * 2 * Math.PI;
                const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start);
                const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
                const d = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${s > 0.5 ? 1 : 0},1 ${x2},${y2} Z`;
                start = end;
                return <path key={i} d={d} fill={colors[i]} opacity="0.85" />;
              });
            })()}
            {n.includes('环形') && <circle cx={50} cy={50} r={20} fill="#0a1f3e" />}
          </svg>
          <div className="flex flex-col gap-1">
            {['1月','2月','3月','4月','5月'].map((l, i) => (
              <div key={i} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: colors[i] }} />
                <span className="text-[9px] text-[#8ba8c8]">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (n === '散点图') {
    const dots = [[15,30],[25,65],[40,25],[55,75],[70,40],[85,60],[60,20],[30,80],[75,50],[45,55]];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {dots.map(([x,y],i) => <circle key={i} cx={x} cy={y} r="3" fill="#4a9eff" opacity="0.75" />)}
          </svg>
        </div>
      </div>
    );
  }

  if (n === '气泡图') {
    const bubbles = [[20,60,8],[40,30,12],[65,70,6],[80,40,10],[30,80,5],[55,20,9]];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {bubbles.map(([x,y,r],i) => (
              <circle key={i} cx={x} cy={y} r={r} fill="#4a9eff" opacity="0.45" stroke="#4a9eff" strokeWidth="1" />
            ))}
          </svg>
        </div>
      </div>
    );
  }

  if (n === '地标图') {
    const pins = [[25,55,'#1677ff'],[60,30,'#22c55e'],[75,65,'#faad14'],[40,20,'#a855f7'],[15,75,'#06b6d4']];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden rounded">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
            <rect width="100" height="100" fill="#071629" />
            {[20,40,60,80].map(x => <line key={x} x1={x} y1={0} x2={x} y2={100} stroke="#0d2347" strokeWidth="1" />)}
            {[25,50,75].map(y => <line key={y} x1={0} y1={y} x2={100} y2={y} stroke="#0d2347" strokeWidth="1" />)}
            {/* roads */}
            <path d="M0,50 Q40,45 100,55" fill="none" stroke="#0a2a50" strokeWidth="3" />
            <path d="M30,0 Q35,50 40,100" fill="none" stroke="#0a2a50" strokeWidth="2" />
            {pins.map(([x,y,c],i) => (
              <g key={i} transform={`translate(${x},${y})`}>
                <path d="M0,-10 C-6,-10,-8,-4,-8,0 A8,8 0 0,0 8,0 C8,-4,6,-10,0,-10Z" fill={c as string} opacity="0.9" />
                <circle cx={0} cy={0} r={2.5} fill="#0a1f3e" />
                <circle cx={0} cy={0} r={10} fill={c as string} opacity="0.15" />
              </g>
            ))}
          </svg>
        </div>
      </div>
    );
  }

  if (n === '热力图') {
    const heatRows = [
      [0.1,0.5,0.9,0.6,0.2,0.8,0.4,0.7],
      [0.7,0.3,0.8,1.0,0.5,0.2,0.9,0.3],
      [0.4,0.8,0.3,0.7,0.9,0.6,0.1,0.8],
      [0.9,0.2,0.6,0.4,0.8,0.3,0.7,0.5],
      [0.3,0.9,0.5,0.8,0.1,0.7,0.4,0.6],
    ];
    const heatColor = (v: number) => {
      const r = Math.round(10 + v * 230);
      const g = Math.round(80 - v * 60);
      const b = Math.round(200 - v * 180);
      return `rgb(${r},${g},${b})`;
    };
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 flex flex-col gap-0.5">
          {heatRows.map((row, ri) => (
            <div key={ri} className="flex-1 flex gap-0.5">
              {row.map((v, ci) => (
                <div key={ci} className="flex-1 rounded-sm" style={{ background: heatColor(v) }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (n === '区域图') {
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden rounded">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
            <rect width="100" height="100" fill="#071629" />
            {/* fake map regions */}
            <path d="M5,15 L40,8 L60,20 L55,45 L30,50 L8,38Z" fill="#1677ff" opacity="0.6" />
            <path d="M55,45 L60,20 L90,25 L92,55 L70,60 L58,52Z" fill="#06b6d4" opacity="0.5" />
            <path d="M5,38 L30,50 L25,70 L5,75Z" fill="#a855f7" opacity="0.5" />
            <path d="M30,50 L55,45 L58,52 L70,60 L65,80 L35,85 L25,70Z" fill="#22c55e" opacity="0.45" />
            <path d="M70,60 L92,55 L90,85 L65,80Z" fill="#faad14" opacity="0.4" />
          </svg>
        </div>
      </div>
    );
  }

  if (n === '轨迹图') {
    const trail = [[10,80],[20,55],[35,65],[50,35],[65,50],[80,20],[90,30]];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden rounded">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect width="100" height="100" fill="#071629" />
            {[20,40,60,80].map(x => <line key={x} x1={x} y1={0} x2={x} y2={100} stroke="#0d2347" strokeWidth="0.8" />)}
            {[25,50,75].map(y => <line key={y} x1={0} y1={y} x2={100} y2={y} stroke="#0d2347" strokeWidth="0.8" />)}
            <polyline
              points={trail.map(([x,y]) => `${x},${y}`).join(' ')}
              fill="none" stroke="#4a9eff" strokeWidth="2" strokeLinejoin="round" strokeDasharray="4,2"
            />
            {trail.map(([x,y],i) => (
              <circle key={i} cx={x} cy={y} r={i===0||i===trail.length-1?4:2.5}
                fill={i===trail.length-1?'#22c55e':i===0?'#faad14':'#4a9eff'}
                stroke="white" strokeWidth="0.8" />
            ))}
          </svg>
        </div>
      </div>
    );
  }

  if (n === '关系图') {
    const nodes = [[50,50],[20,25],[80,25],[15,65],[85,65],[50,15],[30,80]];
    const edges = [[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[2,4],[3,6],[1,3]];
    const colors = ['#1677ff','#06b6d4','#a855f7','#22c55e','#faad14','#ec4899','#06b6d4'];
    return (
      <div className="w-full h-full p-3 flex flex-col">
        <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
        <div className="flex-1 relative overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 100">
            {edges.map(([a,b],i) => (
              <line key={i}
                x1={nodes[a][0]} y1={nodes[a][1]}
                x2={nodes[b][0]} y2={nodes[b][1]}
                stroke="#1677ff" strokeWidth="1" opacity="0.35" />
            ))}
            {nodes.map(([x,y],i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={i===0?8:4} fill={colors[i % colors.length]} opacity="0.85" />
                {i===0 && <circle cx={x} cy={y} r={14} fill="#1677ff" opacity="0.1" />}
              </g>
            ))}
          </svg>
        </div>
      </div>
    );
  }

  if (n.includes('树图')) {
    // index 1..6 → orientation
    const m = n.match(/树图(\d)/);
    const idx = m ? Number(m[1]) : 1;
    const orientation: 'vertical' | 'horizontal' = (idx === 3 || idx === 5) ? 'horizontal' : 'vertical';
    return <TreeChartViz name={n} orientation={orientation} />;
  }

  // Default
  return (
    <div className="w-full h-full p-3 flex flex-col">
      <div className="text-xs text-[#4a9eff] mb-2">{n}</div>
      <div className="flex-1 flex items-end gap-1">
        {[40, 65, 35, 80, 55, 75, 45, 90, 60, 50].map((h, i) => (
          <div key={i} className="flex-1 rounded-sm bg-gradient-to-t from-[#1677ff] to-[#4a9eff]" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Tree Chart — hierarchical layered tree with orthogonal links,
//              expand/collapse nodes; default expands first 2 levels.
// ──────────────────────────────────────────────────────────────
interface TreeNodeData { id: string; label: string; children?: TreeNodeData[]; }
const SAMPLE_TREE: TreeNodeData = {
  id: 'root', label: '加气站集团',
  children: [
    { id: 'a', label: '运营中心', children: [
      { id: 'a1', label: '调度组', children: [{ id: 'a1a', label: '一班' }, { id: 'a1b', label: '二班' }] },
      { id: 'a2', label: '客服组' },
    ]},
    { id: 'b', label: '设备中心', children: [
      { id: 'b1', label: '加气区', children: [{ id: 'b1a', label: '加气机A' }, { id: 'b1b', label: '加气机B' }] },
      { id: 'b2', label: '储罐区', children: [{ id: 'b2a', label: 'LNG罐' }, { id: 'b2b', label: 'CNG罐' }] },
    ]},
    { id: 'c', label: '安全中心', children: [
      { id: 'c1', label: '巡检' }, { id: 'c2', label: '应急' },
    ]},
  ],
};

function TreeChartViz({
  name, orientation = 'vertical', data = SAMPLE_TREE,
}: { name: string; orientation?: 'vertical' | 'horizontal'; data?: TreeNodeData }) {
  const collectIdsByDepth = (node: TreeNodeData, depth: number, acc: string[]) => {
    if (depth < 2 && node.children) acc.push(node.id);
    (node.children ?? []).forEach(c => collectIdsByDepth(c, depth + 1, acc));
    return acc;
  };
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(collectIdsByDepth(data, 0, [])));
  const toggle = (id: string) => setExpanded(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  // Layout: assign positions in a unit grid then scale to viewBox.
  // Vertical: depth → y, leaf order → x. Horizontal: depth → x, leaf order → y.
  type Pos = { id: string; label: string; depth: number; col: number; parent?: string; hasChildren: boolean; isOpen: boolean; };
  const positioned: Pos[] = [];
  let cursor = 0;
  const visit = (node: TreeNodeData, depth: number, parent?: string): number => {
    const open = expanded.has(node.id);
    const hasChildren = !!(node.children && node.children.length > 0);
    if (hasChildren && open) {
      const childCols: number[] = [];
      for (const c of node.children!) childCols.push(visit(c, depth + 1, node.id));
      const col = (childCols[0] + childCols[childCols.length - 1]) / 2;
      positioned.push({ id: node.id, label: node.label, depth, col, parent, hasChildren, isOpen: open });
      return col;
    } else {
      const col = cursor++;
      positioned.push({ id: node.id, label: node.label, depth, col, parent, hasChildren, isOpen: open });
      return col;
    }
  };
  visit(data, 0);

  const maxDepth = Math.max(...positioned.map(p => p.depth));
  const maxCol = Math.max(0, cursor - 1);

  // Node box dimensions (in viewBox units)
  const NODE_W = 88, NODE_H = 28;
  const GAP_DEPTH = 78;   // distance between depth levels
  const GAP_COL = 100;    // distance between sibling cols (leaf spacing)
  const PAD = 24;

  const W = orientation === 'vertical'
    ? Math.max(360, maxCol * GAP_COL + NODE_W + PAD * 2)
    : Math.max(360, maxDepth * GAP_DEPTH + NODE_W + PAD * 2);
  const H = orientation === 'vertical'
    ? Math.max(220, maxDepth * GAP_DEPTH + NODE_H + PAD * 2)
    : Math.max(220, maxCol * GAP_COL + NODE_H + PAD * 2);

  const center = (p: Pos): { cx: number; cy: number } => {
    if (orientation === 'vertical') {
      return { cx: PAD + NODE_W / 2 + p.col * GAP_COL, cy: PAD + NODE_H / 2 + p.depth * GAP_DEPTH };
    }
    return { cx: PAD + NODE_W / 2 + p.depth * GAP_DEPTH, cy: PAD + NODE_H / 2 + p.col * GAP_COL };
  };

  const byId: Record<string, Pos> = {};
  positioned.forEach(p => { byId[p.id] = p; });

  // Build orthogonal connectors parent→child as polyline path
  const connectorPath = (parent: Pos, child: Pos): string => {
    const a = center(parent), b = center(child);
    if (orientation === 'vertical') {
      const ay = a.cy + NODE_H / 2;
      const by = b.cy - NODE_H / 2;
      const my = (ay + by) / 2;
      return `M ${a.cx} ${ay} L ${a.cx} ${my} L ${b.cx} ${my} L ${b.cx} ${by}`;
    } else {
      const ax = a.cx + NODE_W / 2;
      const bx = b.cx - NODE_W / 2;
      const mx = (ax + bx) / 2;
      return `M ${ax} ${a.cy} L ${mx} ${a.cy} L ${mx} ${b.cy} L ${bx} ${b.cy}`;
    }
  };

  return (
    <div className="w-full h-full p-2 flex flex-col">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <div className="text-xs text-[#4a9eff]">{name}</div>
        <div className="text-[9px] text-[#4a6a96]">
          {orientation === 'vertical' ? '纵向' : '横向'} · 点击节点展开/收起
        </div>
      </div>
      <div className="flex-1 overflow-auto rounded bg-[#03142d]/40 border border-[#1a3a6e]">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
          {/* Connectors */}
          {positioned.filter(p => p.parent && byId[p.parent]).map(p => (
            <path key={`l-${p.id}`} d={connectorPath(byId[p.parent!], p)}
              fill="none" stroke="#1677ff" strokeOpacity="0.55" strokeWidth="1.2" />
          ))}
          {/* Nodes */}
          {positioned.map(p => {
            const { cx, cy } = center(p);
            const isRoot = p.depth === 0;
            const fill = isRoot ? '#1677ff' : p.hasChildren ? '#0a1f3e' : '#071629';
            const stroke = isRoot ? '#4a9eff' : p.hasChildren ? '#1677ff' : '#1a3a6e';
            const textColor = isRoot ? '#ffffff' : '#c8dcf8';
            return (
              <g key={p.id} style={{ cursor: p.hasChildren ? 'pointer' : 'default' }}
                onClick={(e) => { e.stopPropagation(); if (p.hasChildren) toggle(p.id); }}>
                <rect x={cx - NODE_W / 2} y={cy - NODE_H / 2} width={NODE_W} height={NODE_H}
                  rx={6} ry={6} fill={fill} stroke={stroke} strokeWidth="1" />
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle"
                  fontSize="11" fill={textColor}>
                  {p.label.length > 8 ? p.label.slice(0, 7) + '…' : p.label}
                </text>
                {p.hasChildren && (
                  <g>
                    <circle cx={cx + NODE_W / 2 - 8} cy={cy - NODE_H / 2 + 8} r="6"
                      fill="#03142d" stroke="#4a9eff" strokeWidth="0.8" />
                    <text x={cx + NODE_W / 2 - 8} y={cy - NODE_H / 2 + 8}
                      textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#4a9eff">
                      {p.isOpen ? '−' : '+'}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Sidebar Material Thumbnail (varied per category + index)
// ──────────────────────────────────────────────────────────────
function SidebarMaterialThumb({ cat, idx }: { cat: string; idx: number }) {
  const i = idx % 8;

  if (cat === 'button') {
    const BTNS = [
      <div key={0} className="px-2 py-0.5 rounded text-[8px] text-white bg-gradient-to-r from-[#1677ff] to-[#0ea5e9] shadow shadow-[#1677ff]/40">主要按钮</div>,
      <div key={1} className="px-2 py-0.5 rounded text-[8px] text-[#1677ff] border border-[#1677ff]">线框按钮</div>,
      <div key={2} className="px-2 py-0.5 rounded-full text-[8px] text-white bg-[#ff4d4f]">危险按钮</div>,
      <div key={3} className="px-2 py-0.5 rounded text-[8px] text-white bg-[#22c55e]">成功按钮</div>,
      <div key={4} className="px-2 py-0.5 rounded-full text-[8px] text-white bg-gradient-to-r from-[#a855f7] to-[#ec4899]">胶囊按钮</div>,
      <div key={5} className="px-2 py-0.5 rounded text-[8px] text-[#faad14] border border-[#faad14]/50 bg-[#faad14]/10">警告按钮</div>,
    ];
    return BTNS[i % BTNS.length];
  }

  if (cat === 'title') {
    const TITLES = [
      <div key={0} className="flex flex-col items-center gap-0.5">
        <div className="text-[9px] text-[#4a9eff]" style={{ fontWeight: 700 }}>大屏标题</div>
        <div className="w-8 h-px bg-[#1677ff]" />
      </div>,
      <div key={1} className="flex items-center gap-1">
        <div className="w-0.5 h-3 bg-[#1677ff] rounded" />
        <div className="text-[9px] text-[#e8f4ff]" style={{ fontWeight: 700 }}>竖线标题</div>
      </div>,
      <div key={2} className="flex items-center gap-0.5">
        <div className="w-1.5 h-1.5 rotate-45 bg-[#06b6d4]" />
        <div className="text-[9px] text-[#06b6d4]" style={{ fontWeight: 700 }}>菱形标题</div>
        <div className="w-1.5 h-1.5 rotate-45 bg-[#06b6d4]" />
      </div>,
      <div key={3} className="flex flex-col items-center gap-0.5">
        <div className="flex items-center gap-1">
          <div className="h-px bg-[#a855f7]/50 w-4" />
          <div className="text-[9px] text-[#a855f7]" style={{ fontWeight: 700 }}>对称标题</div>
          <div className="h-px bg-[#a855f7]/50 w-4" />
        </div>
      </div>,
      <div key={4} className="text-[9px]" style={{ fontWeight: 700, background: 'linear-gradient(90deg,#1677ff,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>渐变标题</div>,
      <div key={5} className="px-1.5 py-0.5 border border-[#22c55e]/50 rounded" style={{ boxShadow: '0 0 6px #22c55e44' }}>
        <div className="text-[9px] text-[#22c55e]" style={{ fontWeight: 700 }}>荧光标题</div>
      </div>,
    ];
    return TITLES[i % TITLES.length];
  }

  if (cat === 'subtitle') {
    const SUBS = [
      <div key={0} className="text-[8px] text-[#c8dcf8]">— 副标题 —</div>,
      <div key={1} className="flex items-center gap-1 text-[8px] text-[#8ba8c8]"><span className="text-[#4a9eff] text-[6px]">▶</span>数据概览</div>,
      <div key={2} className="flex items-center gap-1 text-[8px]"><span className="w-1.5 h-1.5 rounded-full bg-[#1677ff] inline-block shrink-0" /><span className="text-[#c8dcf8]">模块标题</span></div>,
      <div key={3} className="text-[8px] text-[#8ba8c8] border-b border-[#1677ff]/30 pb-0.5">系统状态</div>,
      <div key={4} className="flex items-center gap-0.5 text-[8px] text-[#06b6d4]"><span className="w-0.5 h-3 bg-[#06b6d4] rounded" /><span>实时数据</span></div>,
      <div key={5} className="text-[8px] text-[#4a6a96] tracking-widest">SECTION</div>,
    ];
    return SUBS[i % SUBS.length];
  }

  if (cat === 'border') {
    if (i === 1) return <div className="w-[70%] h-[55%] rounded" style={{ border: '1px dashed #4a9eff88' }} />;
    if (i === 2) return (
      <div className="w-[70%] h-[55%] border border-[#06b6d4]/70 rounded relative">
        <div className="absolute inset-1 rounded border border-[#06b6d4]/30" />
      </div>
    );
    if (i === 3) return (
      <div className="w-[70%] h-[55%] relative" style={{ border: '1px solid #4a9eff44' }}>
        {[{ top: -1, left: -1 }, { top: -1, right: -1 }, { bottom: -1, left: -1 }, { bottom: -1, right: -1 }].map((s, k) => (
          <div key={k} className="absolute w-2 h-2" style={{ ...s, borderTopWidth: k < 2 ? 2 : 0, borderBottomWidth: k >= 2 ? 2 : 0, borderLeftWidth: k % 2 === 0 ? 2 : 0, borderRightWidth: k % 2 !== 0 ? 2 : 0, borderStyle: 'solid', borderColor: '#4a9eff' }} />
        ))}
      </div>
    );
    if (i === 4) return <div className="w-[70%] h-[55%] rounded border border-[#1677ff]" style={{ boxShadow: '0 0 8px #1677ff44, inset 0 0 8px #1677ff11' }} />;
    if (i === 5) return (
      <svg className="w-[70%] h-[55%]" viewBox="0 0 60 40" fill="none">
        <polygon points="8,0 60,0 60,40 0,40 0,8" stroke="#4a9eff" strokeWidth="1.5" strokeOpacity="0.7" fill="none"/>
        <polygon points="8,0 11,0 11,3 8,3" fill="#4a9eff" fillOpacity="0.8"/>
      </svg>
    );
    if (i === 6) return (
      <div className="w-[70%] h-[55%] relative" style={{ border: '1px solid #a855f744' }}>
        {[[0,0],[1,0],[0,1],[1,1]].map(([r,c], k) => (
          <div key={k} className="absolute" style={{ top: r ? 'auto' : -3, bottom: r ? -3 : 'auto', left: c ? 'auto' : -3, right: c ? -3 : 'auto' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-[#a855f7]" />
          </div>
        ))}
      </div>
    );
    if (i === 7) return (
      <svg className="w-[70%] h-[55%]" viewBox="0 0 60 40" fill="none">
        <rect x="1" y="1" width="58" height="38" rx="2" stroke="#22c55e" strokeWidth="1" strokeOpacity="0.6"/>
        <line x1="0" y1="8" x2="6" y2="8" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.8"/>
        <circle cx="6" cy="8" r="1.5" fill="#22c55e" fillOpacity="0.8"/>
        <line x1="60" y1="32" x2="54" y2="32" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.8"/>
        <circle cx="54" cy="32" r="1.5" fill="#22c55e" fillOpacity="0.8"/>
      </svg>
    );
    // default i=0
    return (
      <div className="w-[70%] h-[55%] border border-[#4a9eff]/60 rounded relative">
        {[{ top: -3, left: -3 }, { top: -3, right: -3 }, { bottom: -3, left: -3 }, { bottom: -3, right: -3 }].map((s, k) => (
          <div key={k} className="absolute w-1.5 h-1.5 bg-[#4a9eff] rounded-sm" style={s} />
        ))}
      </div>
    );
  }

  if (cat === 'decor') {
    if (i === 1) return <div className="w-5 h-5 rotate-45 border border-[#06b6d4] bg-[#06b6d4]/10" />;
    if (i === 2) return (
      <svg className="w-12 h-8" viewBox="0 0 48 32" fill="none">
        {[4,8,12,16,20,24,28].map((y, k) => (
          <line key={k} x1="0" y1={y} x2="48" y2={y} stroke="#4a9eff" strokeWidth="0.5" strokeOpacity={0.3 + k * 0.07} strokeDasharray="3 3"/>
        ))}
        <line x1="0" y1="14" x2="48" y2="14" stroke="#4a9eff" strokeWidth="1" strokeOpacity="0.8"/>
      </svg>
    );
    if (i === 3) return (
      <svg className="w-8 h-10" viewBox="0 0 32 40" fill="none">
        <polygon points="16,1 31,9 31,31 16,39 1,31 1,9" stroke="#a855f7" strokeWidth="1.5" strokeOpacity="0.8" fill="none"/>
        <polygon points="16,7 25,12 25,28 16,33 7,28 7,12" stroke="#a855f7" strokeWidth="0.5" strokeOpacity="0.4" fill="#a855f7" fillOpacity="0.05"/>
      </svg>
    );
    if (i === 4) return (
      <svg className="w-12 h-8" viewBox="0 0 48 32" fill="none">
        {Array.from({length:4},(_,r)=>Array.from({length:6},(_,c)=>(
          <circle key={`${r}-${c}`} cx={c*8+4} cy={r*8+4} r="1.5" fill="#f97316" fillOpacity={0.4+r*0.1}/>
        )))}
      </svg>
    );
    if (i === 5) return (
      <svg className="w-12 h-6" viewBox="0 0 48 24" fill="none">
        <polyline points="0,12 8,6 16,12 24,6 32,12 48,6" stroke="#eab308" strokeWidth="1.5" strokeOpacity="0.8" fill="none"/>
        <polyline points="0,18 8,12 16,18 24,12 32,18 48,12" stroke="#eab308" strokeWidth="0.5" strokeOpacity="0.4" fill="none"/>
      </svg>
    );
    if (i === 6) return (
      <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none">
        {Array.from({length:6},(_,k)=>{
          const a = k * 60 * Math.PI/180;
          return <line key={k} x1="16" y1="16" x2={16+13*Math.cos(a)} y2={16+13*Math.sin(a)} stroke="#ec4899" strokeWidth="1" strokeOpacity={0.5+k*0.08}/>;
        })}
        <circle cx="16" cy="16" r="2.5" fill="#ec4899" fillOpacity="0.8"/>
      </svg>
    );
    if (i === 7) return (
      <svg className="w-12 h-8" viewBox="0 0 48 32" fill="none">
        <path d="M6,2 L2,2 L2,30 L6,30" stroke="#ef4444" strokeWidth="1.5" strokeOpacity="0.7" fill="none"/>
        <path d="M42,2 L46,2 L46,30 L42,30" stroke="#ef4444" strokeWidth="1.5" strokeOpacity="0.7" fill="none"/>
        <line x1="14" y1="16" x2="34" y2="16" stroke="#ef4444" strokeWidth="0.5" strokeOpacity="0.4" strokeDasharray="3 3"/>
      </svg>
    );
    // i=0: rings
    return (
      <div className="relative w-8 h-8 flex items-center justify-center">
        <div className="absolute w-8 h-8 rounded-full border border-[#1677ff]/40" />
        <div className="absolute w-5 h-5 rounded-full border border-[#1677ff]/70" />
        <div className="absolute w-2 h-2 rounded-full bg-[#1677ff]/60" />
      </div>
    );
  }

  if (cat === 'bg') {
    const BGS = [
      'linear-gradient(135deg,#03142d,#1a3a6e)',
      'linear-gradient(135deg,#021a1f,#0e3a5f)',
      'linear-gradient(135deg,#160d2e,#3b1c5a)',
      'linear-gradient(135deg,#021a1f,#0f3b3a)',
    ];
    return <div className="w-[70%] h-[55%] rounded" style={{ background: BGS[i % BGS.length] }} />;
  }

  if (cat === 'icon') return <Smile className="w-4 h-4 text-[#4a9eff]" />;

  // other / fallback
  return <Star className="w-4 h-4 text-[#4a9eff]" />;
}



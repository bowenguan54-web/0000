import { useState, useEffect, useRef } from 'react';
import {
  FolderOpen, LayoutTemplate, Database, HelpCircle, UserCircle,
  Eye, Pencil, MoreHorizontal, Copy, ImagePlus, AlignLeft,
  Trash2, Globe, CheckSquare, Check, Monitor, Download,
  ChevronDown, Bell, Plus, FileCode2
} from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { ResourceLibrary } from './ResourceLibrary';
import { TemplateLibrary } from './TemplateLibrary';

type TabType = 'twin' | '2d' | '3d';
type SidebarNav = 'projects' | 'templates' | 'resources';

interface Project {
  id: string;
  name: string;
  date: string;
  published: boolean;
  image: string;
}

const TWIN_PROJECTS: Project[] = [
  {
    id: 't1',
    name: '加气站孪生监控大屏',
    date: '2025-01-15',
    published: true,
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 't2',
    name: '智慧城市数字孪生',
    date: '2025-02-20',
    published: true,
    image: 'https://images.unsplash.com/photo-1760553120209-8e9d5d2493e3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 't3',
    name: '燃气泄漏检测系统',
    date: '2025-03-05',
    published: false,
    image: 'https://images.unsplash.com/photo-1663579747280-17fbf128dd58?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 't4',
    name: '管道压力监测平台',
    date: '2025-03-18',
    published: false,
    image: 'https://images.unsplash.com/photo-1657547152384-d7e30622e3bd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 't5',
    name: 'IoT传感网络可视化',
    date: '2025-04-01',
    published: true,
    image: 'https://images.unsplash.com/photo-1664448010557-cd3c22c21335?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 't6',
    name: '数据中心基础设施监控',
    date: '2025-04-10',
    published: false,
    image: 'https://images.unsplash.com/photo-1686061592689-312bbfb5c055?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
];

const EDITOR_2D_PROJECTS: Project[] = [
  {
    id: 'd1',
    name: '工艺流程图设计',
    date: '2025-01-20',
    published: true,
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 'd2',
    name: '电气系统原理图',
    date: '2025-02-10',
    published: false,
    image: 'https://images.unsplash.com/photo-1663579747280-17fbf128dd58?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 'd3',
    name: '仪表盘2D布局',
    date: '2025-03-22',
    published: true,
    image: 'https://images.unsplash.com/photo-1664448010557-cd3c22c21335?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 'd4',
    name: '管网拓扑图',
    date: '2025-04-05',
    published: false,
    image: 'https://images.unsplash.com/photo-1686061592689-312bbfb5c055?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
];

const EDITOR_3D_PROJECTS: Project[] = [
  {
    id: 'r1',
    name: '加气站3D场景',
    date: '2025-02-28',
    published: true,
    image: 'https://images.unsplash.com/photo-1760553120209-8e9d5d2493e3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
  {
    id: 'r2',
    name: '储气罐三维模型',
    date: '2025-04-12',
    published: false,
    image: 'https://images.unsplash.com/photo-1657547152384-d7e30622e3bd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800',
  },
];

const getProjectsByTab = (tab: TabType): Project[] => {
  switch (tab) {
    case 'twin': return TWIN_PROJECTS;
    case '2d': return EDITOR_2D_PROJECTS;
    case '3d': return EDITOR_3D_PROJECTS;
  }
};

interface ToastMsg {
  id: number;
  text: string;
  type: 'info' | 'success' | 'error';
}

const MORE_MENU_ITEMS = [
  { icon: Copy, label: '复制' },
  { icon: Pencil, label: '重命名' },
  { icon: ImagePlus, label: '上传封面' },
  { icon: AlignLeft, label: '页面描述' },
];

export function HomePage({ onEdit, onEdit2D }: { onEdit?: (projectName: string) => void; onEdit2D?: (projectName: string) => void } = {}) {
  const [activeNav, setActiveNav] = useState<SidebarNav>('projects');
  const [activeTab, setActiveTab] = useState<TabType>('twin');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openMoreId, setOpenMoreId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastRef = useRef(0);

  const currentProjects = getProjectsByTab(activeTab);
  const allSelected = selectedIds.size === currentProjects.length && currentProjects.length > 0;

  useEffect(() => {
    const handler = () => setOpenMoreId(null);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  // Clear selection when tab changes
  useEffect(() => {
    setSelectedIds(new Set());
    setOpenMoreId(null);
  }, [activeTab]);

  const showToast = (text: string, type: ToastMsg['type'] = 'info') => {
    const id = ++toastRef.current;
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(currentProjects.map(p => p.id)));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) {
      showToast('请先选择要删除的项目', 'error');
      return;
    }
    showToast(`已成功删除 ${selectedIds.size} 个项目`, 'success');
    setSelectedIds(new Set());
  };

  const handlePublishSelected = () => {
    if (selectedIds.size === 0) {
      showToast('请先选择要发布的项目', 'error');
      return;
    }
    showToast(`已成功发布 ${selectedIds.size} 个项目`, 'success');
    setSelectedIds(new Set());
  };

  const handleHelp = () => {
    showToast('用户手册下载中，请稍候...', 'info');
    setTimeout(() => {
      const a = document.createElement('a');
      a.href = 'data:application/pdf;base64,JVBERi0xLjQ=';
      a.download = '可视化引擎平台用户手册.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }, 600);
  };

  const TABS = [
    { key: 'twin' as TabType, label: '孪生应用', count: TWIN_PROJECTS.length },
    { key: '2d' as TabType, label: '2D编辑器', count: EDITOR_2D_PROJECTS.length },
    { key: '3d' as TabType, label: '3D编辑器', count: EDITOR_3D_PROJECTS.length },
  ];

  const NAV_ITEMS = [
    { key: 'projects' as SidebarNav, label: '我的项目', icon: FolderOpen },
    { key: 'templates' as SidebarNav, label: '模版库', icon: LayoutTemplate },
    { key: 'resources' as SidebarNav, label: '资源库', icon: Database },
  ];

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#03142d] text-[#e8f4ff]">
      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`px-4 py-2.5 rounded-lg text-sm text-white shadow-2xl pointer-events-auto flex items-center gap-2 animate-[fadeInDown_0.3s_ease]
              ${toast.type === 'success' ? 'bg-[#237804]' : toast.type === 'error' ? 'bg-[#a8071a]' : 'bg-[#1677ff]'}`}
          >
            {toast.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
            {toast.type === 'error' && <span className="w-4 h-4 shrink-0 text-center leading-none">!</span>}
            {toast.type === 'info' && <Download className="w-4 h-4 shrink-0" />}
            {toast.text}
          </div>
        ))}
      </div>

      {/* ── Header ──────────────────────────────────────────── */}
      <header className="h-[60px] shrink-0 flex items-center justify-between px-6 bg-[#0e1d38] border-b border-[#1a3a6e]">
        {/* Left: Logo + System Name */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md flex items-center justify-center bg-gradient-to-br from-[#1677ff] to-[#0ea5e9] shadow-lg shadow-[#1677ff]/30">
            <Monitor className="w-4 h-4 text-white" />
          </div>
          <span className="text-[15px] tracking-wider text-[#e8f4ff]" style={{ fontWeight: 600 }}>
            可视化引擎平台
          </span>
          <div className="h-4 w-px bg-[#1a3a6e] mx-1" />
          <span className="text-xs text-[#4a9eff] bg-[#1677ff]/10 border border-[#1677ff]/30 px-2 py-0.5 rounded">
            v2.5.0
          </span>
        </div>

        {/* Right: Help + Username */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleHelp}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-[#8ba8c8] hover:text-[#4a9eff] hover:bg-[#1677ff]/10 transition-all"
          >
            <HelpCircle className="w-4 h-4" />
            <span>帮助</span>
          </button>
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm text-[#8ba8c8] hover:text-[#e8f4ff] hover:bg-[#1a3a6e]/50 transition-all ml-1">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#1677ff] to-[#0ea5e9] flex items-center justify-center">
              <span className="text-[10px] text-white" style={{ fontWeight: 700 }}>A</span>
            </div>
            <span>admin</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Left Sidebar ──────────────────────────────────── */}
        <aside className="w-[200px] shrink-0 flex flex-col py-5 gap-1 bg-[#0e1d38] border-r border-[#1a3a6e]">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveNav(item.key)}
                className={`relative flex items-center gap-3 mx-3 px-4 py-2.5 rounded-lg text-sm transition-all
                  ${isActive
                    ? 'bg-[#1677ff]/15 text-[#4a9eff]'
                    : 'text-[#8ba8c8] hover:bg-[#1677ff]/8 hover:text-[#c8dcf8]'
                  }`}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#1677ff]" />
                )}
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* ── Main Content ──────────────────────────────────── */}
        <main className="flex-1 flex flex-col overflow-hidden">

          {activeNav === 'projects' ? (
            <>
              {/* Tab bar + Actions */}
              <div className="flex items-center justify-between px-6 shrink-0 bg-[#03142d] border-b border-[#1a3a6e]">
                <div className="flex items-center">
                  {TABS.map(tab => {
                    const isActive = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        className={`relative px-5 py-4 text-sm transition-colors
                          ${isActive ? 'text-[#4a9eff]' : 'text-[#8ba8c8] hover:text-[#c8dcf8]'}`}
                      >
                        {tab.label}
                        <span className={`ml-1 ${isActive ? 'text-[#4a9eff]' : 'text-[#4a6a96]'}`}>
                          ({tab.count})
                        </span>
                        {isActive && (
                          <div className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full bg-[#1677ff]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Action buttons - all tabs */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAll}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs border transition-all
                      ${allSelected
                        ? 'border-[#1677ff] text-[#4a9eff] bg-[#1677ff]/10'
                        : 'border-[#1a3a6e] text-[#8ba8c8] hover:border-[#4a9eff] hover:text-[#4a9eff]'
                      }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    全选
                  </button>
                  <button
                    onClick={handleDeleteSelected}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs border border-[#1a3a6e] text-[#8ba8c8] hover:border-[#ff4d4f] hover:text-[#ff4d4f] hover:bg-[#ff4d4f]/5 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    一键删除
                  </button>
                  <button
                    onClick={handlePublishSelected}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs border border-[#1677ff]/50 text-[#4a9eff] bg-[#1677ff]/10 hover:bg-[#1677ff]/20 hover:border-[#1677ff] transition-all"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    一键发布
                  </button>
                </div>
              </div>

              {/* Card Grid */}
              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                  {/* New project card – only enabled for twin tab per spec */}
                  <div
                    onClick={() => {
                      if (activeTab === 'twin') {
                        if (onEdit) onEdit('新建孪生应用');
                        else showToast('已进入新增项目页面', 'success');
                      } else if (activeTab === '2d') {
                        if (onEdit2D) onEdit2D('新建2D拓扑图');
                        else showToast('已进入2D编辑器', 'success');
                      } else {
                        showToast('3D编辑器建设中', 'info');
                      }
                    }}
                    className="group relative rounded-xl cursor-pointer transition-all duration-200 border border-dashed border-[#1a3a6e] hover:border-[#1677ff] bg-[#0a1f3e]/50 hover:bg-[#1677ff]/10 flex flex-col items-center justify-center min-h-[210px] gap-3"
                  >
                    <div className="w-14 h-14 rounded-full flex items-center justify-center bg-[#1677ff]/10 border border-[#1677ff]/30 group-hover:bg-[#1677ff]/20 group-hover:border-[#1677ff] transition-all">
                      <Plus className="w-7 h-7 text-[#4a9eff]" />
                    </div>
                    <div className="text-sm text-[#c8dcf8]">新增项目</div>
                    <div className="text-[11px] text-[#4a6a96]">
                      {activeTab === 'twin' ? '点击创建孪生应用' : activeTab === '2d' ? '点击创建2D项目' : '点击创建3D项目'}
                    </div>
                  </div>

                  {currentProjects.map(project => {
                    const isSelected = selectedIds.has(project.id);
                    return (
                      <div key={project.id} className="relative">
                        {/* Card wrapper (overflow-hidden for image scale) */}
                        <div
                          className={`group rounded-xl overflow-hidden cursor-pointer transition-all duration-200
                            ${isSelected
                              ? 'border-2 border-[#1677ff] shadow-lg shadow-[#1677ff]/20'
                              : 'border border-[#1a3a6e] hover:border-[#2a5aae] hover:shadow-lg hover:shadow-[#1677ff]/10'
                            }
                            bg-[#0a1f3e]`}
                        >
                          {/* Image area */}
                          <div className="relative h-[148px] overflow-hidden bg-[#071629]">
                            <ImageWithFallback
                              src={project.image}
                              alt={project.name}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                            />

                            {/* Selection checkbox */}
                            <div
                              className={`absolute top-2 left-2 z-20 transition-opacity duration-200
                                ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                              onClick={e => { e.stopPropagation(); toggleSelect(project.id); }}
                            >
                              <div
                                className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer transition-all
                                  ${isSelected
                                    ? 'bg-[#1677ff] border-2 border-[#1677ff]'
                                    : 'bg-black/40 border-2 border-white/70 hover:border-[#4a9eff]'
                                  }`}
                              >
                                {isSelected && <Check className="w-3 h-3 text-white" />}
                              </div>
                            </div>

                            {/* Hover overlay */}
                            <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-[#03142d]/75">
                              <button
                                className="flex flex-col items-center gap-1 px-2.5 py-2 rounded-lg text-[#e8f4ff] hover:bg-[#1677ff]/30 transition-all"
                                onClick={() => showToast(`预览：${project.name}`)}
                              >
                                <Eye className="w-5 h-5" />
                                <span className="text-[10px]">预览</span>
                              </button>
                              <button
                                className="flex flex-col items-center gap-1 px-2.5 py-2 rounded-lg text-[#e8f4ff] hover:bg-[#1677ff]/30 transition-all"
                                onClick={() => {
                                  if (activeTab === '2d') {
                                    if (onEdit2D) onEdit2D(project.name); else showToast(`编辑：${project.name}`);
                                  } else if (activeTab === 'twin') {
                                    if (onEdit) onEdit(project.name); else showToast(`编辑：${project.name}`);
                                  } else {
                                    showToast('3D编辑器建设中', 'info');
                                  }
                                }}
                              >
                                <Pencil className="w-5 h-5" />
                                <span className="text-[10px]">编辑</span>
                              </button>
                              <button
                                className="flex flex-col items-center gap-1 px-2.5 py-2 rounded-lg text-[#e8f4ff] hover:bg-[#1677ff]/30 transition-all"
                                onClick={e => {
                                  e.stopPropagation();
                                  setOpenMoreId(prev => prev === project.id ? null : project.id);
                                }}
                              >
                                <MoreHorizontal className="w-5 h-5" />
                                <span className="text-[10px]">更多</span>
                              </button>
                            </div>
                          </div>

                          {/* Card Info */}
                          <div className="px-3 py-2.5">
                            <div
                              className="text-sm truncate text-[#d6eaff] mb-1.5"
                              title={project.name}
                            >
                              {project.name}
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-[#4a6a96]">{project.date}</span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full border
                                  ${project.published
                                    ? 'text-[#52c41a] bg-[#52c41a]/10 border-[#52c41a]/30'
                                    : 'text-[#faad14] bg-[#faad14]/10 border-[#faad14]/30'
                                  }`}
                              >
                                {project.published ? '已发布' : '未发布'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* More Dropdown – outside overflow-hidden card */}
                        {openMoreId === project.id && (
                          <div
                            className="absolute right-0 bottom-[58px] z-50 w-36 rounded-xl shadow-2xl py-1 border border-[#1a3a6e] bg-[#0d2347]"
                            onClick={e => e.stopPropagation()}
                          >
                            {/* Arrow pointer */}
                            <div className="absolute bottom-[-6px] right-4 w-3 h-3 rotate-45 bg-[#0d2347] border-r border-b border-[#1a3a6e]" />
                            {MORE_MENU_ITEMS.map(item => {
                              const Icon = item.icon;
                              return (
                                <button
                                  key={item.label}
                                  className="flex items-center gap-2.5 w-full px-4 py-2 text-xs text-[#8ba8c8] hover:bg-[#1677ff]/15 hover:text-[#4a9eff] transition-all"
                                  onClick={() => {
                                    showToast(`${item.label}：${project.name}`, 'info');
                                    setOpenMoreId(null);
                                  }}
                                >
                                  <Icon className="w-3.5 h-3.5 shrink-0" />
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : activeNav === 'templates' ? (
            <TemplateLibrary
              onToast={showToast}
              onCreateProject={() => onEdit ? onEdit('项目1') : showToast('已进入新增项目页面', 'success')}
            />
          ) : (
            <ResourceLibrary onToast={showToast} />
          )}
        </main>
      </div>
    </div>
  );
}
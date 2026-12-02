'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Menu,
  Search,
  Bell,
  Sparkles,
  CheckCircle2,
  ChevronDown,
  FolderGit2,
  Globe,
  PlusCircle,
  Check,
  Layers,
} from 'lucide-react';
import { useQA } from '@/lib/qa-store';

interface HeaderProps {
  onToggleSidebar: () => void;
  pageTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  pageTitle = 'Dashboard Overview',
}) => {
  const {
    projects,
    selectedProjectId,
    activeProject,
    setSelectedProjectId,
    setIsCreateProjectOpen,
  } = useQA();

  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProjectMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 sm:px-6 bg-white border-b border-slate-200/80 shadow-xs">
      {/* Left: Mobile hamburger + Page Title + Project Switcher */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 text-slate-600 rounded-lg hover:bg-slate-100 lg:hidden focus:outline-hidden focus:ring-2 focus:ring-blue-500 shrink-0"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:block shrink-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            {pageTitle}
          </h1>
        </div>

        {/* Vertical Divider */}
        <div className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" />

        {/* Global Project Switcher Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProjectMenuOpen(!projectMenuOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-300 text-slate-800 transition shadow-2xs group focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
            title="Switch Active QA Project Workspace"
          >
            {activeProject ? (
              <>
                <div className="w-5 h-5 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[10px] shrink-0 font-mono">
                  {activeProject.key.slice(0, 3)}
                </div>
                <div className="text-left leading-tight truncate max-w-[130px] sm:max-w-[170px]">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {activeProject.name}
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">
                    {activeProject.environment}
                  </p>
                </div>
              </>
            ) : (
              <>
                <Globe className="w-4 h-4 text-slate-500 shrink-0" />
                <div className="text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-800">
                    All Projects
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Aggregated View ({projects.length})
                  </p>
                </div>
              </>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform ${
                projectMenuOpen ? 'rotate-180' : ''
              } shrink-0`}
            />
          </button>

          {/* Dropdown Menu */}
          {projectMenuOpen && (
            <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-50 animate-in fade-in zoom-in-95">
              <div className="px-3 pb-2 pt-1 border-b border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Switch QA Workspace
                </span>
                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                  {projects.length} Projects
                </span>
              </div>

              {/* All Projects Option */}
              <div className="p-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectId('all');
                    setProjectMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition ${
                    selectedProjectId === 'all'
                      ? 'bg-blue-50/80 text-blue-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                      <Globe className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="font-semibold text-xs leading-none">All Projects (Overview)</p>
                      <p className="text-[10px] text-slate-400 mt-1">Cross-project aggregated metrics</p>
                    </div>
                  </div>
                  {selectedProjectId === 'all' && (
                    <Check className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                </button>
              </div>

              <div className="my-1 border-t border-slate-100" />

              {/* Individual Projects List */}
              <div className="px-3 py-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Individual Workspaces
                </span>
              </div>

              <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
                {projects.map((p) => {
                  const isSelected = selectedProjectId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        setProjectMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition ${
                        isSelected
                          ? 'bg-blue-50/80 text-blue-700 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[10px] font-mono shrink-0 ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {p.key.slice(0, 3)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs truncate leading-none">
                            {p.name}
                          </p>
                          <span className="text-[10px] text-slate-400 mt-0.5 inline-block">
                            {p.environment} • {p.testCount} tests
                          </span>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-blue-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Bottom: Create New Project */}
              <div className="p-1 pt-1.5 border-t border-slate-100 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProjectMenuOpen(false);
                    setIsCreateProjectOpen(true);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-xl transition"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Create New QA Project</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Search input */}
      <div className="hidden lg:flex items-center flex-1 max-w-sm mx-6">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search requirements, test cases, defects..."
            className="w-full pl-10 pr-4 py-1.5 text-xs text-slate-800 placeholder-slate-400 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            readOnly
            value=""
          />
        </div>
      </div>

      {/* Right: Quick Action, Notifications & Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Primary Action Button */}
        <Link
          href="/test-cases"
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs hover:shadow-sm transition-all focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Generate Tests</span>
        </Link>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
          </button>
        </div>

        {/* Vertical Divider */}
        <div className="h-6 w-px bg-slate-200" />

        {/* User Profile */}
        <div className="flex items-center gap-2.5 pl-1 cursor-pointer group">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-slate-900 text-white font-semibold text-xs shadow-xs ring-1 ring-slate-200">
            AR
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>
          <div className="hidden xl:block text-left">
            <p className="text-xs font-semibold text-slate-800 leading-tight group-hover:text-blue-600 transition-colors">
              Alex Rivera
            </p>
            <p className="text-[11px] text-slate-500 leading-none">
              QA Engineer
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};

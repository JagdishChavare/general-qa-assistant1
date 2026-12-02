'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileSearch,
  Sparkles,
  Bug,
  Database,
  FileDiff,
  Zap,
  Globe,
  Settings,
  ShieldCheck,
  X,
  Layers,
  Link2,
  Split,
  Lock,
} from 'lucide-react';
import { useQA } from '@/lib/qa-store';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const { testCases, bugs, filteredTestCases, filteredBugs, activeProject } = useQA();

  const navItems = [
    {
      name: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      name: 'Requirement Analyzer',
      href: '/requirements',
      icon: FileSearch,
      badge: 'AI',
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    },
    {
      name: 'Test Case Generator',
      href: '/test-cases',
      icon: Sparkles,
      badge: filteredTestCases.length > 0 ? String(filteredTestCases.length) : null,
      badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    },
    {
      name: 'Bug Report Generator',
      href: '/bugs',
      icon: Bug,
      badge: filteredBugs.length > 0 ? String(filteredBugs.length) : null,
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    },
    {
      name: 'Smart Test Data',
      href: '/test-data',
      icon: Database,
      badge: '32+',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    },
    {
      name: 'API Test Generator & Validator',
      href: '/api-validator',
      icon: FileDiff,
      badge: 'API',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    },
    {
      name: 'Cross-Browser Matrix',
      href: '/cross-browser',
      icon: Globe,
      badge: 'Matrix',
      badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    },
    {
      name: 'Page Speed & Vitals',
      href: '/page-speed',
      icon: Zap,
      badge: 'Speed',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    },
    {
      name: 'Links & Accessibility',
      href: '/link-a11y-audit',
      icon: Link2,
      badge: 'a11y',
      badgeColor: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
    },
    {
      name: 'Visual UI Diff',
      href: '/visual-diff',
      icon: Split,
      badge: 'Diff',
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    },
    {
      name: 'Security & SSL Audit',
      href: '/security-audit',
      icon: Lock,
      badge: 'Sec',
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    },
    {
      name: 'Settings',
      href: '/settings',
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Dark Navy Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-72 bg-[#0B132B] border-r border-slate-800/80 text-slate-200 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand / Logo Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800/80 bg-[#0B132B]">
          <Link href="/" className="flex items-center gap-3 group" onClick={onClose}>
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/30 ring-1 ring-white/20 group-hover:bg-blue-500 transition-colors">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base text-white tracking-tight">General QA</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-400/30">
                  AI Agent
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                AI Quality Assistant
              </p>
            </div>
          </Link>

          {/* Close button for mobile */}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/80 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Card */}
        <div className="px-4 py-3 mx-4 my-3 bg-slate-900/90 rounded-xl border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
            <div className="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center text-xs font-bold font-mono shrink-0 border border-blue-500/30">
              {activeProject ? activeProject.key.slice(0, 3) : <Layers className="w-3.5 h-3.5" />}
            </div>
            <div className="truncate min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold leading-none">
                {activeProject ? 'Active Project' : 'All Projects'}
              </p>
              <p className="text-xs text-white font-medium truncate mt-0.5">
                {activeProject ? activeProject.name : 'Cross-Project Hub'}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/60 shrink-0">
            {activeProject ? activeProject.environment : 'All'}
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto" aria-label="Main Navigation">
          <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
            AI QA Toolkit
          </div>

          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                  }`}
                />
                <span className="truncate flex-1">{item.name}</span>

                {item.badge && (
                  <span
                    className={`ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      item.badgeColor ||
                      (isActive
                        ? 'bg-blue-500/40 text-white border-blue-400/40'
                        : 'bg-slate-800 text-slate-300 border-slate-700')
                    }`}
                  >
                    {item.badge}
                  </span>
                )}

                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-white/70" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-[#090F21]">
          <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="text-slate-400 font-medium">Daily QA Tools</span>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-1.5 py-0.5 rounded">
                READY
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Test generator, bug rephraser, test data, cross-browser & performance active.
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span>General QA Assistant</span>
            <span className="text-slate-400">v1.4</span>
          </div>
        </div>
      </aside>
    </>
  );
};

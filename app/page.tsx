'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/DashboardLayout';
import { MetricCard } from '@/components/MetricCard';
import { useQA } from '@/lib/qa-store';
import {
  FolderKanban,
  CheckCircle2,
  Bug,
  ShieldAlert,
  Sparkles,
  FileSearch,
  PlusCircle,
  X,
  ArrowRight,
  FolderGit2,
  Clock,
  Database,
  FileDiff,
  Globe,
  Zap,
} from 'lucide-react';

export default function DashboardPage() {
  const {
    projects,
    selectedProjectId,
    activeProject,
    setSelectedProjectId,
    filteredTestCases,
    filteredBugs,
    activities,
    setIsCreateProjectOpen,
  } = useQA();

  const displayTestCases = filteredTestCases;
  const displayBugs = filteredBugs;
  const passedTestsCount = displayTestCases.filter((tc) => tc.status === 'Passed').length;
  const coveragePct =
    displayTestCases.length > 0
      ? Math.round((passedTestsCount / displayTestCases.length) * 100)
      : 0;

  const quickTools = [
    {
      title: 'Requirement Analyzer',
      desc: 'Evaluate requirements & extract acceptance criteria',
      href: '/requirements',
      icon: FileSearch,
      iconColor: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      buttonText: 'Analyze',
    },
    {
      title: 'Test Case Generator',
      desc: 'Input requirement & auto-generate positive/negative/edge tests',
      href: '/test-cases',
      icon: Sparkles,
      iconColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
      buttonText: 'Generate',
    },
    {
      title: 'Bug Report Generator',
      desc: 'Rephrase raw bug explanation into structured defect ticket',
      href: '/bugs',
      icon: Bug,
      iconColor: 'text-rose-600',
      bgColor: 'bg-rose-50',
      buttonText: 'Report Bug',
    },
    {
      title: 'Smart Test Data',
      desc: 'Instant boundary values, XSS payloads & test credit cards',
      href: '/test-data',
      icon: Database,
      iconColor: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      buttonText: 'Get Payloads',
    },
    {
      title: 'Cross-Browser Matrix',
      desc: 'Risk-based Tier 1-3 device matrix & engine quirks checklist',
      href: '/cross-browser',
      icon: Globe,
      iconColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
      buttonText: 'Plan Matrix',
    },
    {
      title: 'API Test Generator & Validator',
      desc: 'Generate API test suites from cURL & validate JSON schema contract diffs',
      href: '/api-validator',
      icon: FileDiff,
      iconColor: 'text-amber-600',
      bgColor: 'bg-amber-50',
      buttonText: 'Generate & Validate',
    },
    {
      title: 'Page Speed & Vitals',
      desc: 'Benchmark LCP, INP, CLS & auto-create performance bug tickets',
      href: '/page-speed',
      icon: Zap,
      iconColor: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      buttonText: 'Audit Speed',
    },
  ];

  return (
    <DashboardLayout pageTitle="QA Dashboard">
      {/* Welcome Heading Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200/80 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/60">
              <Sparkles className="w-3 h-3 text-blue-600" />
              General QA Assistant
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              7 Tools Active
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Daily QA Operations Hub
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            AI-powered daily assistance for test derivation, bug reports, test data, cross-browser compatibility, and API contract validation.
          </p>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsCreateProjectOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New QA Project</span>
          </button>
        </div>
      </div>

      {/* Active Workspace Context Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 mb-8 rounded-2xl border border-blue-100 bg-blue-50/70 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs font-mono shadow-xs shrink-0">
            {activeProject ? activeProject.key.slice(0, 3) : <Globe className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                {activeProject ? activeProject.name : 'All Projects (Aggregated Overview)'}
              </span>
              {activeProject ? (
                <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/90 border border-blue-200 px-2 py-0.5 rounded-full font-mono">
                  [{activeProject.key}] • {activeProject.environment}
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                  {projects.length} Total Projects
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {activeProject
                ? `Dashboard metrics, generated test cases, and defect logs are currently filtered exclusively for ${activeProject.name}.`
                : 'Showing company-wide aggregated QA stats across all project workspaces. Select a workspace below to isolate.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeProject ? (
            <button
              type="button"
              onClick={() => setSelectedProjectId('all')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-100/70 border border-blue-200 rounded-xl transition shadow-2xs"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              <span>View All Projects</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreateProjectOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-100/70 border border-blue-200 rounded-xl transition shadow-2xs"
            >
              <PlusCircle className="w-3.5 h-3.5 text-blue-600" />
              <span>Add Workspace</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-8">
        <MetricCard
          title="Active Projects"
          value={String(projects.length)}
          change={activeProject ? `Scoped: ${activeProject.key}` : `${projects.length} configured`}
          trend="neutral"
          icon={FolderKanban}
          iconBgColor="bg-blue-50"
          iconTextColor="text-blue-600"
          subtext="Workspace projects"
        />

        <MetricCard
          title={activeProject ? `${activeProject.key} Test Cases` : 'Generated Test Cases'}
          value={String(displayTestCases.length)}
          change={displayTestCases.length > 0 ? `${passedTestsCount} verified` : '0 tests'}
          trend={displayTestCases.length > 0 ? 'up' : 'neutral'}
          icon={CheckCircle2}
          iconBgColor="bg-emerald-50"
          iconTextColor="text-emerald-600"
          subtext={activeProject ? `Scoped to ${activeProject.key}` : 'From user requirements'}
        />

        <MetricCard
          title={activeProject ? `${activeProject.key} Bug Reports` : 'Logged Bug Reports'}
          value={String(displayBugs.length)}
          change={displayBugs.length > 0 ? `${displayBugs.length} active` : '0 bugs'}
          trend={displayBugs.length > 0 ? 'down' : 'neutral'}
          icon={Bug}
          iconBgColor="bg-rose-50"
          iconTextColor="text-rose-600"
          subtext={activeProject ? `Logged in ${activeProject.key}` : 'Cross-project defects'}
        />

        <MetricCard
          title={activeProject ? `${activeProject.key} Pass Rate` : 'Test Pass Rate'}
          value={`${coveragePct}%`}
          change={displayTestCases.length > 0 ? `${passedTestsCount}/${displayTestCases.length} passing` : 'No runs yet'}
          trend={coveragePct > 0 ? 'up' : 'neutral'}
          icon={ShieldAlert}
          iconBgColor="bg-indigo-50"
          iconTextColor="text-indigo-600"
          subtext={activeProject ? `${activeProject.environment} SLA` : 'Execution progress'}
        />
      </section>

      {/* Quick Access QA Tools */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs mb-8">
        <div className="pb-3 border-b border-slate-100 mb-4">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Daily QA Assistant Tools
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a specialized tool to streamline your daily testing workflow
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.title}
                href={tool.href}
                className="flex flex-col justify-between p-4 rounded-xl border border-slate-200/90 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-md transition-all duration-200 group"
              >
                <div>
                  <div
                    className={`w-9 h-9 rounded-lg ${tool.bgColor} ${tool.iconColor} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-semibold text-slate-800 text-xs sm:text-sm group-hover:text-blue-600 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {tool.desc}
                  </p>
                </div>

                <div className="mt-4 pt-2 flex items-center justify-between text-xs font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                  <span>{tool.buttonText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Projects Table & Activity Stream Split Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Projects List */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:px-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Project Workspaces ({projects.length})
              </h2>
              <p className="text-[11px] text-slate-400">
                Click any project to switch the active workspace and scope metrics
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateProjectOpen(true)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              + Add Project
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="p-8 text-center">
              <FolderGit2 className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No Projects Added Yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Click "+ New QA Project" above to organize test cases by project.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {projects.map((p) => {
                const isActive = selectedProjectId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`p-4 sm:px-6 flex items-center justify-between gap-4 transition ${
                      isActive ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs font-mono shrink-0 shadow-2xs ${
                          isActive
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.key.slice(0, 3)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {p.name}
                          </p>
                          <span className="text-[10px] font-mono font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {p.key}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {p.environment} • Created at {p.createdAt}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-100/80 px-2.5 py-1 rounded-xl border border-blue-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                          Current Workspace
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedProjectId(p.id)}
                          className="text-xs font-semibold text-slate-600 hover:text-blue-600 hover:bg-white hover:border-blue-200 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 transition shadow-2xs"
                        >
                          Switch To
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Activity Stream */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100 mb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Recent QA Activity
              </h2>
            </div>

            {activities.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                <Clock className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                <p className="text-xs font-medium">No activity logged yet.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Generate test cases or log bugs to see live activity stream.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {activities.slice(0, 8).map((act) => (
                  <div key={act.id} className="text-xs pb-2 border-b border-slate-100 last:border-0">
                    <p className="text-slate-800 font-medium">{act.action}</p>
                    <p className="text-blue-600 font-semibold truncate text-[11px]">{act.target}</p>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">{act.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </DashboardLayout>
  );
}

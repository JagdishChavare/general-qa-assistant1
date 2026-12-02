'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateBugReportFromExplanation, GeneratedBugReport } from '@/lib/ai-agent';
import { exportBugReportsToExcel } from '@/lib/excel-export';
import {
  Bug,
  Sparkles,
  Copy,
  Check,
  Lightbulb,
  FileCode,
  AlertCircle,
  ChevronRight,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Wrench,
  Search,
  ArrowRight,
  Send,
  Download,
  FileSpreadsheet,
} from 'lucide-react';

export default function BugsPage() {
  const {
    bugs,
    filteredBugs: storeFilteredBugs,
    activeProject,
    selectedProjectId,
    setSelectedProjectId,
    projects,
    addBugReport,
  } = useQA();

  const [explanation, setExplanation] = useState('');
  const [project, setProject] = useState(activeProject ? activeProject.name : 'Core Web App');
  const [environment, setEnvironment] = useState(activeProject ? activeProject.environment : 'Staging');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedBug, setSelectedBug] = useState<GeneratedBugReport | null>(
    storeFilteredBugs.length > 0 ? storeFilteredBugs[0] : null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [exportedExcel, setExportedExcel] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');

  // Update form defaults when activeProject changes
  React.useEffect(() => {
    if (activeProject) {
      setProject(activeProject.name);
      setEnvironment(activeProject.environment);
    }
  }, [activeProject]);

  // Quick preset explanations for easy testing
  const presets = [
    {
      label: '500 Empty Cart Crash',
      text: 'when user clicks checkout button with an empty shopping cart it throws 500 internal server error and screen goes completely blank white instead of showing empty cart message',
      project: 'E-Commerce Checkout',
    },
    {
      label: 'Token Refresh Loop',
      text: 'after 15 minutes of inactivity the auth token refresh loops indefinitely making 50 network calls in 2 seconds and freezes browser tab',
      project: 'Customer SSO Auth',
    },
    {
      label: 'Avatar Upload Hang',
      text: 'uploading profile avatar image larger than 5MB on mobile hangs indefinitely without any progress bar or size limit error alert',
      project: 'Profile Settings',
    },
    {
      label: 'Duplicate Charge on Double Click',
      text: 'user rapidly double clicks the Pay Now button and the gateway charges their credit card twice with two separate transaction IDs instead of disabling the button',
      project: 'Payment Gateway',
    },
  ];

  const handleGenerateBug = (e: React.FormEvent) => {
    e.preventDefault();
    if (!explanation.trim()) return;

    setIsGenerating(true);
    setTimeout(() => {
      const generated = generateBugReportFromExplanation(explanation, project, environment);
      addBugReport(generated);
      setSelectedBug(generated);
      setExplanation('');
      setIsGenerating(false);
    }, 400);
  };

  const handleCopyMarkdown = (bug: GeneratedBugReport) => {
    navigator.clipboard.writeText(bug.markdown);
    setCopiedId(bug.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyTitleOnly = (title: string) => {
    navigator.clipboard.writeText(title);
    setCopiedTitle(true);
    setTimeout(() => setCopiedTitle(false), 2000);
  };

  const handleExportExcel = () => {
    if (filteredBugs.length === 0) return;
    exportBugReportsToExcel(filteredBugs, activeProject ? activeProject.name : undefined);
    setExportedExcel(true);
    setTimeout(() => setExportedExcel(false), 2000);
  };

  const baseBugs = storeFilteredBugs;
  const filteredBugs = baseBugs.filter(
    (b) =>
      b.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
      b.project.toLowerCase().includes(filterQuery.toLowerCase()) ||
      b.id.toLowerCase().includes(filterQuery.toLowerCase()) ||
      (b.projectKey && b.projectKey.toLowerCase().includes(filterQuery.toLowerCase()))
  );

  return (
    <DashboardLayout pageTitle="Bug Report Generator & Rephraser">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
              <Bug className="w-3 h-3 text-rose-600" />
              AI Defect Synthesizer &amp; Rephraser
            </span>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
              {activeProject ? `${activeProject.key}: ${filteredBugs.length} Defects` : `${bugs.length} Total Defects`}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Bug Report Generator &amp; Rephraser
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter informal, unstructured bug notes. The AI agent professionally rephrases the <strong>Defect Title</strong>, <strong>Steps to Reproduce</strong>, <strong>Expected Behavior</strong>, and <strong>Actual Behavior</strong> with root-cause analysis.
          </p>
        </div>

        {filteredBugs.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl shadow-xs transition"
              title="Export all defect reports to Microsoft Excel spreadsheet (.xlsx)"
            >
              {exportedExcel ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Defects Exported!</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export to Excel (.xlsx)</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Active Workspace Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-rose-50/60 border border-rose-200/60 rounded-2xl shadow-2xs text-xs mb-6">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-rose-900 uppercase tracking-wider text-[10px]">
            Target Workspace:
          </span>
          {activeProject ? (
            <span className="font-mono font-bold text-rose-700 bg-white border border-rose-200 px-2.5 py-1 rounded-lg shadow-2xs">
              [{activeProject.key}] {activeProject.name} ({activeProject.environment})
            </span>
          ) : (
            <span className="font-semibold text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs">
              All Projects Aggregated ({bugs.length} total defects)
            </span>
          )}
          <span className="text-slate-400">•</span>
          <span className="text-slate-600 font-medium">
            Showing {filteredBugs.length} defect reports
          </span>
        </div>

        {activeProject && (
          <button
            type="button"
            onClick={() => setSelectedProjectId('all')}
            className="text-xs font-semibold text-rose-700 bg-white hover:bg-rose-100/60 px-3 py-1 rounded-lg border border-rose-200 transition"
          >
            View All Defects Across Workspaces
          </button>
        )}
      </div>

      {/* Input Explanation Generator Form */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs mb-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Raw Bug Explanation Input
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            Auto-Rephrases Title, Steps, Expected &amp; Actual
          </span>
        </div>

        <form onSubmit={handleGenerateBug} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Explain the Defect in Plain Words *
              </label>
              {/* Presets */}
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 flex-wrap">
                <Lightbulb className="w-3 h-3 text-amber-500" />
                <span>Try quick note:</span>
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setExplanation(p.text);
                      setProject(p.project);
                    }}
                    className="text-rose-600 hover:text-rose-800 hover:underline px-1.5 py-0.5 bg-rose-50 rounded text-[11px] font-medium"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              required
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="e.g. when user clicks checkout button with an empty shopping cart it throws 500 internal server error and screen goes completely blank white instead of showing empty cart message..."
              className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Affected Project Workspace
              </label>
              <select
                value={project}
                onChange={(e) => {
                  setProject(e.target.value);
                  const matched = projects.find((p) => p.name === e.target.value);
                  if (matched) setEnvironment(matched.environment);
                }}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-rose-500 font-medium"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    [{p.key}] {p.name}
                  </option>
                ))}
                {!projects.some((p) => p.name === project) && (
                  <option value={project}>{project}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Environment
              </label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-rose-500"
              >
                <option value="Staging">Staging</option>
                <option value="Development">Development</option>
                <option value="QA-Live">QA-Live</option>
                <option value="Production">Production</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              ⚡ Converts raw notes into formal Jira / GitHub bug tickets in 1 click
            </span>
            <button
              type="submit"
              disabled={isGenerating || !explanation.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl shadow-xs transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGenerating ? 'Synthesizing & Rephrasing...' : '⚡ Generate Rephrased Bug Report'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Generated Bug Reports Output */}
      {baseBugs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <Bug className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {activeProject
              ? `No Bug Reports for ${activeProject.name} Yet`
              : 'No Bug Reports Generated Yet'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
            {activeProject
              ? `Describe any bug above to log it under [${activeProject.key}], or switch to "All Projects" to view bugs from other projects.`
              : 'Describe any bug in plain words above. The AI agent will auto-rephrase the defect title, steps to reproduce, expected result, and actual result.'}
          </p>
          {activeProject && bugs.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedProjectId('all')}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition"
            >
              View All {bugs.length} Defects Across Workspaces
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Bug List */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Defect Reports ({filteredBugs.length} of {baseBugs.length})
                </h2>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-lg transition"
                >
                  <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                  <span>{exportedExcel ? 'Exported!' : 'Export .xlsx'}</span>
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Filter defects by keyword or project key..."
                  className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-hidden focus:border-rose-500"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
              {filteredBugs.map((b) => {
                const isSelected = selectedBug?.id === b.id;
                const sevColor =
                  b.severity === 'Critical'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : b.severity === 'Major'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200';

                return (
                  <div
                    key={b.id}
                    onClick={() => setSelectedBug(b)}
                    className={`p-4 cursor-pointer transition-colors ${
                      isSelected ? 'bg-rose-50/50 border-l-4 border-l-rose-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                          {b.id}
                        </span>
                        {b.projectKey && (
                          <span className="font-mono text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                            {b.projectKey}
                          </span>
                        )}
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${sevColor}`}>
                          {b.severity}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                          {b.priority}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {b.project}
                        </span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 mt-1" />
                    </div>

                    <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug mt-1">
                      {b.title}
                    </p>

                    <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between">
                      <span>Env: {b.environment}</span>
                      <span>{b.createdAt}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inspector / Rephrased Output Card */}
          <div className="lg:col-span-7">
            {selectedBug && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs sticky top-20 space-y-5">
                {/* Header & Actions */}
                <div className="flex flex-wrap items-center justify-between pb-3 border-b border-slate-100 gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                      {selectedBug.id}
                    </span>
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      AI Rephrased Defect Report
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyTitleOnly(selectedBug.title)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors border border-slate-200"
                      title="Copy rephrased title only"
                    >
                      {copiedTitle ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedTitle ? 'Title Copied' : 'Copy Title'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyMarkdown(selectedBug)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded-lg transition-colors shadow-2xs"
                      title="Copy full Markdown for Jira or GitHub"
                    >
                      {copiedId === selectedBug.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied for Jira!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy for Jira / GitHub</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 1. Rephrased Title */}
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Rephrased Defect Title</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                    {selectedBug.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                    <span>Severity: <strong className="text-rose-600 font-semibold">{selectedBug.severity}</strong></span>
                    <span>•</span>
                    <span>Priority: <strong className="text-slate-800 font-semibold">{selectedBug.priority}</strong></span>
                    <span>•</span>
                    <span>Environment: <strong className="text-slate-800 font-semibold">{selectedBug.environment}</strong></span>
                    <span>•</span>
                    <span>Project: <strong className="text-slate-800 font-semibold">{selectedBug.project}</strong></span>
                  </div>
                </div>

                {/* Comparison: Original User Notes */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-600 block mb-1">Raw User Explanation (Before Rephrasing):</span>
                  <p className="text-slate-600 italic leading-relaxed">"{selectedBug.rawExplanation}"</p>
                </div>

                {/* 2. Rephrased Steps to Reproduce */}
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
                    Rephrased Steps to Reproduce
                  </div>
                  <div className="space-y-2">
                    {selectedBug.stepsToReproduce.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 bg-slate-50/70 rounded-xl border border-slate-200 text-xs flex items-start gap-2.5"
                      >
                        <span className="font-mono font-bold text-rose-600 shrink-0 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                          Step {idx + 1}
                        </span>
                        <span className="text-slate-800 leading-relaxed">{step}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Rephrased Expected vs Actual Behavior */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-800 mb-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Expected Behavior</span>
                    </div>
                    <p className="text-emerald-900 leading-relaxed">{selectedBug.expectedBehavior}</p>
                  </div>

                  <div className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-200">
                    <div className="flex items-center gap-1.5 font-bold text-rose-800 mb-1.5">
                      <XCircle className="w-4 h-4 text-rose-600" />
                      <span>Actual Behavior</span>
                    </div>
                    <p className="text-rose-900 leading-relaxed">{selectedBug.actualBehavior}</p>
                  </div>
                </div>

                {/* 4. Root Cause Analysis & Diagnostic Notes */}
                <div className="p-3.5 bg-indigo-50/50 rounded-xl border border-indigo-200 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-indigo-900 mb-1">
                    <Wrench className="w-4 h-4 text-indigo-600" />
                    <span>Root Cause Analysis &amp; Diagnostic Notes</span>
                  </div>
                  <p className="text-indigo-950 leading-relaxed">{selectedBug.rootCauseNotes}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

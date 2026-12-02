'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateTestCasesFromRequirement, GeneratedTestCase } from '@/lib/ai-agent';
import { exportTestCasesToExcel } from '@/lib/excel-export';
import { DocumentUploadZone } from '@/components/DocumentUploadZone';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  ChevronRight,
  Download,
  Check,
  FileText,
  Lightbulb,
  Copy,
  Search,
  ShieldCheck,
  Filter,
  FileSpreadsheet,
} from 'lucide-react';

export default function TestCasesPage() {
  const {
    testCases,
    filteredTestCases,
    activeProject,
    selectedProjectId,
    setSelectedProjectId,
    addTestCases,
    updateTestCaseStatus,
  } = useQA();

  const [requirementText, setRequirementText] = useState('');
  const [moduleName, setModuleName] = useState('Core Feature');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedCase, setSelectedCase] = useState<GeneratedTestCase | null>(
    filteredTestCases.length > 0 ? filteredTestCases[0] : null
  );
  const [exported, setExported] = useState(false);
  const [exportedExcel, setExportedExcel] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTypeFilter, setActiveTypeFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick prompt presets for convenient testing
  const presets = [
    {
      label: 'Password Reset OTP',
      module: 'Authentication',
      text: 'Users must be able to reset password via 6-digit email OTP. The OTP expires in 10 minutes, allows at most 3 failed attempts, and invalidates upon successful password update.',
    },
    {
      label: 'Checkout Payment',
      module: 'Payments',
      text: 'Customer submits credit card for order checkout. If transaction amount > $100, trigger 3DS challenge. If card is declined due to insufficient funds, show clear error and keep cart items.',
    },
    {
      label: 'File Upload Limit',
      module: 'Media Service',
      text: 'Allow users to upload PDF and PNG documents up to 10MB in size. Block executable files (.exe, .sh), sanitize file names, and show upload progress percentage.',
    },
    {
      label: 'Cart Inventory Hold',
      module: 'Inventory',
      text: 'When a user adds an item to cart, hold inventory reservation for 15 minutes. If user checkout finishes in 15 minutes decrement stock permanently; otherwise return to stock.',
    },
  ];

  const runGenerate = (textToUse: string, modToUse: string = moduleName) => {
    if (!textToUse.trim()) return;

    setIsGenerating(true);
    setTimeout(() => {
      const generated = generateTestCasesFromRequirement(textToUse, modToUse || 'General');
      addTestCases(generated, textToUse);
      if (generated.length > 0) {
        setSelectedCase(generated[0]);
      }
      setIsGenerating(false);
    }, 400);
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    runGenerate(requirementText, moduleName);
  };

  const handleExport = () => {
    if (filteredCases.length === 0) return;
    const blob = new Blob([JSON.stringify(filteredCases, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `test-cases-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  };

  const handleExportExcel = () => {
    if (filteredCases.length === 0) return;
    exportTestCasesToExcel(filteredCases, activeProject ? activeProject.name : undefined);
    setExportedExcel(true);
    setTimeout(() => setExportedExcel(false), 2000);
  };

  const handleCopyTestCase = (tc: GeneratedTestCase) => {
    const formatted = [
      `*Test Case ${tc.id}:* ${tc.title}`,
      `- Module: ${tc.module}`,
      `- Type: ${tc.type} | Priority: ${tc.priority}`,
      `- Preconditions: ${tc.preconditions}`,
      '',
      '*Steps to Execute:*',
      ...tc.steps.map((s, i) => `${i + 1}. ${s}`),
      '',
      `*Expected Result:* ${tc.expectedResult}`,
    ].join('\n');

    navigator.clipboard.writeText(formatted);
    setCopiedId(tc.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const baseTestCases = filteredTestCases;

  const filteredCases = baseTestCases.filter((tc) => {
    const matchesType = activeTypeFilter === 'All' || tc.type.includes(activeTypeFilter);
    const matchesSearch =
      tc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tc.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tc.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tc.projectKey && tc.projectKey.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesType && matchesSearch;
  });

  const passedCount = baseTestCases.filter((tc) => tc.status === 'Passed').length;
  const failedCount = baseTestCases.filter((tc) => tc.status === 'Failed').length;
  const pendingCount = baseTestCases.filter((tc) => tc.status === 'Pending').length;

  return (
    <DashboardLayout pageTitle="Test Case Generator">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              <Sparkles className="w-3 h-3 text-blue-600" />
              AI Requirement-to-Test Generator
            </span>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
              {testCases.length} Test Cases Total
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Test Case Generator
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter feature specs or PRD requirements to generate full-coverage test cases across Happy Path, Validation, Boundary, Concurrency, and Security.
          </p>
        </div>

        {filteredCases.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl shadow-xs transition"
              title="Export test suite to Microsoft Excel spreadsheet (.xlsx)"
            >
              {exportedExcel ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Excel Exported!</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export to Excel (.xlsx)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-2xs transition-colors"
            >
              {exported ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Exported</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>JSON</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Requirement Input Generator Box */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs mb-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Input Requirement / Specification
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            AI Test Suite Synthesizer
          </span>
        </div>

        {/* Document Upload Dropzone (.md, Word, Excel) */}
        <div className="mb-4">
          <DocumentUploadZone
            label="Upload Requirement Doc (.md, Word, Excel)"
            acceptedFormatsText=".md, .txt, .docx (Word), .xlsx / .xls / .csv (Excel)"
            onDocumentLoaded={(extractedText, meta) => {
              setRequirementText(extractedText);
              if (moduleName === 'Core Feature' && meta.fileName) {
                const cleanModuleName = meta.fileName
                  .replace(/\.[^/.]+$/, '')
                  .replace(/[-_]/g, ' ')
                  .replace(/\b\w/g, (c) => c.toUpperCase());
                setModuleName(cleanModuleName);
              }
            }}
            onAutoGenerate={() => {
              if (requirementText.trim()) {
                runGenerate(requirementText, moduleName);
              }
            }}
          />
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Requirement Description *
              </label>
              {/* Preset pill chips */}
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 flex-wrap">
                <Lightbulb className="w-3 h-3 text-amber-500" />
                <span>Try prompt:</span>
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setRequirementText(p.text);
                      setModuleName(p.module);
                    }}
                    className="text-blue-600 hover:text-blue-800 hover:underline px-1.5 py-0.5 bg-blue-50/70 rounded text-[11px] font-medium"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={4}
              required
              value={requirementText}
              onChange={(e) => setRequirementText(e.target.value)}
              placeholder="e.g. Users must be able to reset password with email OTP within 10 minutes. Maximum 3 failed attempts permitted..."
              className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 max-w-xs w-full">
              <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                Module Name:
              </label>
              <input
                type="text"
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
                placeholder="e.g. Authentication"
                className="text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg w-full focus:bg-white focus:outline-hidden focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isGenerating || !requirementText.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGenerating ? 'Generating Test Suite...' : '⚡ Generate Comprehensive Test Suite'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Test Cases Output Section */}
      {baseTestCases.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {activeProject
              ? `No Test Cases for ${activeProject.name} Yet`
              : 'No Test Cases Generated Yet'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
            {activeProject
              ? `Generate tests above to populate the [${activeProject.key}] workspace, or switch to "All Projects" to view tests across other projects.`
              : 'Type or paste a requirement in the box above and click Generate Comprehensive Test Suite. The AI agent will auto-generate Happy Path, Negative, Boundary, Edge, and Security test cases.'}
          </p>
          {activeProject && testCases.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedProjectId('all')}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition"
            >
              View All {testCases.length} Tests Across Workspaces
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Active Workspace Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-blue-50/70 border border-blue-200/60 rounded-2xl shadow-2xs text-xs">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-blue-900 uppercase tracking-wider text-[10px]">
                Workspace Scope:
              </span>
              {activeProject ? (
                <span className="font-mono font-bold text-blue-700 bg-white border border-blue-200 px-2.5 py-1 rounded-lg shadow-2xs">
                  [{activeProject.key}] {activeProject.name} ({activeProject.environment})
                </span>
              ) : (
                <span className="font-semibold text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shadow-2xs">
                  All Projects Aggregated ({testCases.length} total tests)
                </span>
              )}
              <span className="text-slate-400">•</span>
              <span className="text-slate-600 font-medium">
                Showing {filteredCases.length} tests
              </span>
            </div>

            {activeProject && (
              <button
                type="button"
                onClick={() => setSelectedProjectId('all')}
                className="text-xs font-semibold text-blue-700 bg-white hover:bg-blue-100/60 px-3 py-1 rounded-lg border border-blue-200 transition"
              >
                View All Projects
              </button>
            )}
          </div>

          {/* Status Quick Stats & Filters */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                Filter:
              </span>
              {['All', 'Positive', 'Negative', 'Boundary', 'Edge Case', 'Security'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setActiveTypeFilter(type)}
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium transition ${
                    activeTypeFilter === type
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> {passedCount} Passed
              </span>
              <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                <XCircle className="w-3.5 h-3.5" /> {failedCount} Failed
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <Clock className="w-3.5 h-3.5" /> {pendingCount} Pending
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* List */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-100 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    Test Cases ({filteredCases.length} of {baseTestCases.length})
                  </h2>
                  <span className="text-xs text-slate-400">Click to view details</span>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search test cases by title, ID or module..."
                    className="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-hidden focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
                {filteredCases.map((tc) => {
                  const isSelected = selectedCase?.id === tc.id;
                  const statusIcon =
                    tc.status === 'Passed' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : tc.status === 'Failed' ? (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500" />
                    );

                  const priorityColor =
                    tc.priority === 'Critical'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : tc.priority === 'High'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200';

                  return (
                    <div
                      key={tc.id}
                      onClick={() => setSelectedCase(tc)}
                      className={`p-4 flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/60 border-l-4 border-l-blue-600' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="mt-0.5 shrink-0">{statusIcon}</div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            <span className="font-mono font-bold text-xs text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                              {tc.id}
                            </span>
                            {tc.projectKey && (
                              <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                                {tc.projectKey}
                              </span>
                            )}
                            <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                              {tc.module}
                            </span>
                            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                              {tc.type}
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${priorityColor}`}>
                              {tc.priority}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug">
                            {tc.title}
                          </p>
                          <span className="text-[11px] text-slate-400 mt-1 block">
                            Generated {tc.createdAt}
                          </span>
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-slate-300 mt-1 shrink-0" />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inspector */}
            <div className="lg:col-span-6">
              {selectedCase && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs sticky top-20 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                        {selectedCase.id}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        Test Specification
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyTestCase(selectedCase)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors border border-slate-200"
                        title="Copy test case for Jira or TestRail"
                      >
                        {copiedId === selectedCase.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Test Case</span>
                          </>
                        )}
                      </button>

                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                          selectedCase.status === 'Passed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : selectedCase.status === 'Failed'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {selectedCase.status}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">
                      {selectedCase.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-2 text-xs text-slate-500 flex-wrap">
                      <span>Module: <strong className="text-slate-800">{selectedCase.module}</strong></span>
                      <span>•</span>
                      <span>Priority: <strong className="text-slate-800">{selectedCase.priority}</strong></span>
                      <span>•</span>
                      <span>Type: <strong className="text-blue-600 font-semibold">{selectedCase.type}</strong></span>
                    </div>
                  </div>

                  {/* Preconditions */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <p className="font-semibold text-slate-700 mb-1">Preconditions &amp; Test Environment:</p>
                    <p className="text-slate-600 leading-relaxed">{selectedCase.preconditions}</p>
                  </div>

                  {/* Steps */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Execution Steps ({selectedCase.steps.length})
                    </p>
                    {selectedCase.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 bg-slate-50/70 rounded-xl border border-slate-200/70 text-xs flex items-start gap-2.5"
                      >
                        <span className="font-mono font-bold text-blue-600 shrink-0 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                          {idx + 1}
                        </span>
                        <span className="text-slate-800 leading-relaxed">{step}</span>
                      </div>
                    ))}
                  </div>

                  {/* Expected Result */}
                  <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-200 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-800 mb-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Expected Outcome</span>
                    </div>
                    <p className="text-emerald-900 leading-relaxed">{selectedCase.expectedResult}</p>
                  </div>

                  {/* Status Toggle Buttons */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">Execution Status:</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateTestCaseStatus(selectedCase.id, 'Failed')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors ${
                          selectedCase.status === 'Failed'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200'
                        }`}
                      >
                        Mark as Failed
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTestCaseStatus(selectedCase.id, 'Passed')}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors ${
                          selectedCase.status === 'Passed'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                        }`}
                      >
                        Mark as Passed
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

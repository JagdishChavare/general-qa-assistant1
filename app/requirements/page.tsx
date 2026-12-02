'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/DashboardLayout';
import { analyzeRequirementText, RequirementAnalysis } from '@/lib/ai-agent';
import { useQA } from '@/lib/qa-store';
import { exportEstimationToExcel } from '@/lib/excel-export';
import { exportEstimationToWord } from '@/lib/word-export';
import { DocumentUploadZone } from '@/components/DocumentUploadZone';
import {
  FileSearch,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Lightbulb,
  HelpCircle,
  Clock,
  BarChart3,
  Copy,
  Check,
  Layers,
  Calendar,
  AlertCircle,
  FileCode,
  Download,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';

export default function RequirementsPage() {
  const router = useRouter();
  const { activeProject } = useQA();

  const [inputSpec, setInputSpec] = useState('');
  const [analysis, setAnalysis] = useState<RequirementAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [exportedExcel, setExportedExcel] = useState(false);
  const [exportedWord, setExportedWord] = useState(false);

  const presets = [
    {
      label: 'OAuth 2.0 Login Flow',
      text: 'Users must be able to authenticate using Google or GitHub OAuth. If authentication fails, display specific error code. Store encrypted session token in HTTP-only cookie with 1-hour expiration. Refresh token if user remains active.',
    },
    {
      label: 'Inventory Cart Reservation',
      text: 'When a user adds an item to cart, temporarily hold stock reservation for 15 minutes. If checkout is completed within 15 minutes, permanently decrement warehouse stock. If expired, automatically release reserved stock back to public inventory.',
    },
    {
      label: 'Stripe Payment Checkout',
      text: 'Users enter billing details and credit card through Stripe Elements. Validate card formatting and CVV on blur. On submit, trigger charge and display receipt with transaction ID. If card declines, display bank decline reason without clearing other form fields.',
    },
  ];

  const runAnalysis = (textToAnalyze: string) => {
    if (!textToAnalyze.trim()) return;

    setIsAnalyzing(true);
    setTimeout(() => {
      const result = analyzeRequirementText(textToAnalyze);
      setAnalysis(result);
      setIsAnalyzing(false);
    }, 400);
  };

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysis(inputSpec);
  };

  const handleCopyQuestions = () => {
    if (!analysis || analysis.clarificationsToAsk.length === 0) return;
    const formatted = [
      `*QA Pre-Testing Clarifications for:* "${inputSpec.slice(0, 70)}..."`,
      '',
      ...analysis.clarificationsToAsk.map(
        (q, idx) =>
          `${idx + 1}. [${q.category}] [${q.importance}] ${q.question}\n   ↳ Why: ${q.reason}`
      ),
      '',
      `*Rough QA Estimation:* ~${analysis.roughEstimation.totalHoursMin}-${analysis.roughEstimation.totalHoursMax} Hours (${analysis.roughEstimation.storyPoints} Story Points, ${analysis.roughEstimation.complexity} Complexity)`,
    ].join('\n');

    navigator.clipboard.writeText(formatted);
    setCopiedQuestions(true);
    setTimeout(() => setCopiedQuestions(false), 2500);
  };

  const handleExportExcel = () => {
    if (!analysis) return;
    exportEstimationToExcel(analysis, inputSpec, activeProject ? activeProject.name : undefined);
    setExportedExcel(true);
    setTimeout(() => setExportedExcel(false), 2500);
  };

  const handleExportWord = async () => {
    if (!analysis) return;
    await exportEstimationToWord(analysis, inputSpec, activeProject ? activeProject.name : undefined);
    setExportedWord(true);
    setTimeout(() => setExportedWord(false), 2500);
  };

  const getComplexityBadge = (complexity: string) => {
    switch (complexity) {
      case 'Very High':
        return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300';
      case 'High':
        return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300';
      case 'Medium':
        return 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300';
      default:
        return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300';
    }
  };

  const getImportanceBadge = (importance: string) => {
    switch (importance) {
      case 'Critical':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'High':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <DashboardLayout pageTitle="Requirement Analyzer & QA Estimation">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <FileSearch className="w-3 h-3 text-indigo-600" />
              AI Requirement &amp; PRD Review
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Estimation &amp; Clarification Engine
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Requirement Analyzer &amp; QA Sizing
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Detect ambiguity, generate essential clarification questions to ask Product/Dev before testing, and get rough QA hour estimations.
          </p>
        </div>

        {analysis && (
          <div className="flex items-center gap-2 shrink-0">
            {/* Primary Word Export */}
            <button
              type="button"
              onClick={handleExportWord}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition"
              title="Export complete Estimation report as a styled Microsoft Word (.docx) document"
            >
              {exportedWord ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Word Report Exported!</span>
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  <span>Export Word (.docx)</span>
                </>
              )}
            </button>

            {/* Secondary Excel Export */}
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-2xs transition"
              title="Export as Excel spreadsheet (.xlsx)"
            >
              {exportedExcel ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Excel Exported</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                  <span>Excel (.xlsx)</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Input Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs mb-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Input User Story, Feature Spec or PRD Clause
            </h2>
          </div>
          {/* Preset Buttons */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-500">
            <Lightbulb className="w-3 h-3 text-amber-500" />
            <span>Sample:</span>
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setInputSpec(p.text)}
                className="text-indigo-600 hover:text-indigo-800 hover:underline px-1 py-0.5 bg-indigo-50 rounded text-[11px]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Document Upload Zone (.md, Word, Excel) */}
        <div className="mb-4">
          <DocumentUploadZone
            label="Upload Specification Document (.md, Word, Excel)"
            acceptedFormatsText=".md, .txt, .docx (Word), .xlsx / .xls / .csv (Excel)"
            onDocumentLoaded={(extractedText) => {
              setInputSpec(extractedText);
            }}
            onAutoGenerate={() => {
              if (inputSpec.trim()) {
                runAnalysis(inputSpec);
              }
            }}
          />
        </div>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <textarea
            rows={5}
            required
            value={inputSpec}
            onChange={(e) => setInputSpec(e.target.value)}
            placeholder="Type or paste any requirement, acceptance criteria, or PRD story here (e.g. OAuth login flow, cart reservation, checkout limits)..."
            className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed"
          />

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-400">
              {inputSpec.split(/\s+/).filter(Boolean).length} words entered
            </span>

            <div className="flex items-center gap-2">
              {inputSpec && (
                <button
                  type="button"
                  onClick={() => {
                    setInputSpec('');
                    setAnalysis(null);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Clear
                </button>
              )}
              <button
                type="submit"
                disabled={isAnalyzing || !inputSpec.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isAnalyzing ? 'Analyzing & Sizing...' : '⚡ Analyze & Estimate QA Effort'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div className="space-y-8">
          {/* Section 1: Rough QA Estimation Highlight Cards */}
          <div>
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  Approximate / Rough QA Estimation
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  Formula grounded in test design, data setup, execution &amp; retest buffer
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportWord}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl transition shadow-2xs"
                  title="Export complete Estimation report as a styled Microsoft Word (.docx) document"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{exportedWord ? 'Exported!' : 'Export Word (.docx)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition"
                  title="Export as Excel spreadsheet (.xlsx)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
                  <span>Excel</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                  <span>Rough QA Effort</span>
                  <Clock className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {analysis.roughEstimation.totalHoursMin} - {analysis.roughEstimation.totalHoursMax}{' '}
                  <span className="text-sm font-normal text-slate-500">Hours</span>
                </div>
                <div className="mt-1 text-xs text-indigo-600 font-medium">
                  ~{(analysis.roughEstimation.totalHoursMin / 8).toFixed(1)} to{' '}
                  {(analysis.roughEstimation.totalHoursMax / 8).toFixed(1)} QA Days
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                  <span>Story Points (Agile)</span>
                  <BarChart3 className="w-4 h-4 text-blue-500" />
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-blue-600">
                  {analysis.roughEstimation.storyPoints}{' '}
                  <span className="text-sm font-normal text-slate-500">SP</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">Standard Fibonacci sizing</div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                  <span>Complexity Rating</span>
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-lg text-lg border font-bold ${getComplexityBadge(
                      analysis.roughEstimation.complexity
                    )}`}
                  >
                    {analysis.roughEstimation.complexity}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">Based on rules &amp; integrations</div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                  <span>Estimated Test Cases</span>
                  <Layers className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-emerald-600">
                  {analysis.roughEstimation.estimatedTestCases.min} -{' '}
                  {analysis.roughEstimation.estimatedTestCases.max}{' '}
                  <span className="text-sm font-normal text-slate-500">Cases</span>
                </div>
                <div className="mt-1 text-xs text-emerald-700 font-medium">Positive, negative &amp; boundary</div>
              </div>
            </div>

            {/* Phase Breakdown & Estimation Drivers */}
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-3 border-b border-slate-100 mb-3 flex items-center justify-between">
                  <span>QA Phase-by-Phase Allocation</span>
                  <span className="text-slate-400 font-normal">Approx Hours</span>
                </h3>
                <div className="space-y-2.5">
                  {analysis.roughEstimation.breakdown.map((b, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-3 p-2.5 bg-slate-50/70 rounded-xl border border-slate-200 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900">{b.phase}</div>
                        <div className="text-slate-500 text-[11px] mt-0.5">{b.description}</div>
                      </div>
                      <span className="font-mono font-bold text-indigo-600 bg-white px-2 py-1 rounded border border-slate-200 shrink-0">
                        {b.hours}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-3 border-b border-slate-100 mb-3">
                    Key Complexity &amp; Sizing Drivers
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {analysis.roughEstimation.estimationFactors.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs text-indigo-900">
                  <span className="font-semibold">💡 QA Lead Tip:</span> If test environment setup or mocks are delayed
                  by dev, add an additional 20% contingency to execution cycles.
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Questions to Clarify Before Testing (HIGHLIGHTED) */}
          <div className="bg-white rounded-2xl border border-indigo-200 p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-base font-bold text-slate-900">
                    What to Clarify Before Starting Testing ({analysis.clarificationsToAsk.length})
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Questions to clarify with BA, Product Manager, or Dev Lead before writing test scripts to avoid rework.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyQuestions}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition"
              >
                {copiedQuestions ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied for Jira / Slack!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Copy Questions for BA / PM</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {analysis.clarificationsToAsk.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/60 hover:bg-white transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                        {item.id}
                      </span>
                      <span className="text-xs font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {item.category}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${getImportanceBadge(
                        item.importance
                      )}`}
                    >
                      {item.importance} Priority
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 leading-snug">
                    ❓ {item.question}
                  </p>

                  <div className="mt-2 text-xs text-slate-600 flex items-start gap-1.5 bg-white p-2.5 rounded-lg border border-slate-200">
                    <span className="font-semibold text-slate-700 shrink-0">Why clarify now:</span>
                    <span>{item.reason}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Acceptance Criteria & Edge Cases */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Extracted Acceptance Criteria ({analysis.acceptanceCriteria.length})
                </h3>
                <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  Structured
                </span>
              </div>

              <div className="space-y-3">
                {analysis.acceptanceCriteria.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-blue-600">{c.id}</span>
                      <span className="text-[10px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {c.type}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-snug">{c.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 mb-3">
                  Identified Edge Cases &amp; Risks
                </h3>
                <div className="space-y-2">
                  {analysis.edgeCasesIdentified.map((edge, i) => (
                    <div
                      key={i}
                      className="p-2.5 bg-amber-50/60 rounded-xl border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>{edge}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-900 to-indigo-950 text-white rounded-2xl p-5 shadow-md">
                <h4 className="font-bold text-sm">Ready to Generate Test Cases?</h4>
                <p className="text-xs text-slate-300 mt-1">
                  Convert this requirement and estimation directly into executable test cases.
                </p>
                <Link
                  href="/test-cases"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
                >
                  <span>Go to Test Case Generator</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

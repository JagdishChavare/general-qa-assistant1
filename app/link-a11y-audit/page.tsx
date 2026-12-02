'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateBugReportFromExplanation } from '@/lib/ai-agent';
import {
  Link2,
  Globe,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Bug,
  Sparkles,
  Loader2,
  RotateCcw,
  Eye,
  Search,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react';

interface CheckedResource {
  url: string;
  label: string;
  kind: 'link' | 'image';
  status: number;
  ok: boolean;
  latencyMs: number;
  error?: string;
}

interface A11yIssue {
  rule: string;
  severity: 'Critical' | 'Warning';
  count: number;
  detail: string;
  samples: string[];
}

interface SeoCheck {
  rule: string;
  passed: boolean;
  value: string;
}

interface LinkA11yAuditResult {
  url: string;
  statusCode: number;
  testedAt: string;
  overallScore: number;
  linkHealthScore: number;
  a11yScore: number;
  seoScore: number;
  summary: {
    linksChecked: number;
    imagesChecked: number;
    brokenCount: number;
    a11yIssueCount: number;
    seoPassedCount: number;
    seoTotalCount: number;
  };
  resources: CheckedResource[];
  a11yIssues: A11yIssue[];
  seoChecks: SeoCheck[];
  detectedIssues: string[];
}

export default function LinkA11yAuditPage() {
  const { addBugReport } = useQA();
  const [urlInput, setUrlInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<LinkA11yAuditResult | null>(null);
  const [resourceFilter, setResourceFilter] = useState<'all' | 'broken'>('all');
  const [bugLogged, setBugLogged] = useState(false);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a valid target URL (e.g., https://example.com or http://localhost:3000).');
      return;
    }

    setIsScanning(true);
    setErrorMsg(null);
    setBugLogged(false);

    try {
      const res = await fetch('/api/audit-links-a11y', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReport(null);
        setErrorMsg(data.error || `Scan failed with HTTP ${res.status}.`);
      } else {
        setReport(data as LinkA11yAuditResult);
      }
    } catch (err) {
      setReport(null);
      setErrorMsg(err instanceof Error ? err.message : 'Network error while running scan.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleReset = () => {
    setUrlInput('');
    setReport(null);
    setErrorMsg(null);
    setBugLogged(false);
  };

  const handleLogDefect = () => {
    if (!report) return;
    const summaryText =
      report.detectedIssues.length > 0
        ? report.detectedIssues.slice(0, 5).join(' ')
        : `Broken links or accessibility checks flagged on ${report.url}.`;

    const generated = generateBugReportFromExplanation(
      `Broken Link & WCAG Accessibility scan on ${report.url} scored Links ${report.linkHealthScore}/100, A11y ${report.a11yScore}/100, SEO ${report.seoScore}/100. Findings: ${summaryText}`,
      'Links, Accessibility & SEO QA',
      `Links ${report.linkHealthScore}/100 | A11y ${report.a11yScore}/100 | SEO ${report.seoScore}/100`
    );

    addBugReport({
      ...generated,
      severity: report.summary.brokenCount > 0 || report.a11yScore < 65 ? 'Critical' : generated.severity,
    });
    setBugLogged(true);
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 60) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 85) return 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800/60';
    if (score >= 60) return 'bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800/60';
    return 'bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-800/60';
  };

  const visibleResources = report
    ? resourceFilter === 'broken'
      ? report.resources.filter((r) => !r.ok)
      : report.resources
    : [];

  return (
    <DashboardLayout pageTitle="Broken Links, Accessibility & SEO Scanner">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Link2 className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              Broken Links, WCAG Accessibility &amp; SEO Scanner
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Renders the live page in headless Chrome, verifies every link &amp; image HTTP status, and audits WCAG 2.1 + SEO metadata.
            </p>
          </div>
          {report && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
              <button
                type="button"
                onClick={handleLogDefect}
                disabled={bugLogged}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <Bug className="h-3.5 w-3.5" />
                {bugLogged ? 'Defect Logged to Tracker' : 'Log Findings as Bug'}
              </button>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleScan}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <label
            htmlFor="link-a11y-url"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
          >
            Target Page URL (public site or localhost)
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="link-a11y-url"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com or http://localhost:3000"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={isScanning}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {isScanning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Crawling DOM &amp; Links...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run Live Scan
                </>
              )}
            </button>
          </div>
          {errorMsg && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </form>

        {/* Empty State */}
        {!report && !isScanning && !errorMsg && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <Search className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-200">
              Enter a URL to run a live Broken Link, WCAG &amp; SEO scan
            </h2>
            <p className="mx-auto mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
              Uses headless Chrome to evaluate rendered DOM links, images, missing <code className="text-xs">alt</code> text,
              unlabeled form inputs, heading hierarchy, and SEO tags.
            </p>
          </div>
        )}

        {/* Results */}
        {report && (
          <div className="space-y-6">
            {/* Score Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className={`rounded-xl border p-4 ${getScoreBg(report.overallScore)}`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overall Health</div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.overallScore)}`}>
                  {report.overallScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  HTTP {report.statusCode} · {new Date(report.testedAt).toLocaleTimeString()}
                </div>
              </div>

              <div className={`rounded-xl border p-4 ${getScoreBg(report.linkHealthScore)}`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Link &amp; Asset Health</div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.linkHealthScore)}`}>
                  {report.linkHealthScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {report.summary.brokenCount} broken of {report.summary.linksChecked + report.summary.imagesChecked} checked
                </div>
              </div>

              <div className={`rounded-xl border p-4 ${getScoreBg(report.a11yScore)}`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">WCAG Accessibility</div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.a11yScore)}`}>
                  {report.a11yScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">{report.summary.a11yIssueCount} issue rule(s) flagged</div>
              </div>

              <div className={`rounded-xl border p-4 ${getScoreBg(report.seoScore)}`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">SEO Meta Readiness</div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.seoScore)}`}>
                  {report.seoScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {report.summary.seoPassedCount}/{report.summary.seoTotalCount} checks passed
                </div>
              </div>
            </div>

            {/* WCAG & SEO Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* WCAG Accessibility */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                  <Eye className="h-4 w-4 text-indigo-500" />
                  WCAG Accessibility Audit ({report.a11yIssues.length})
                </h2>
                {report.a11yIssues.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    No common WCAG 2.1 violations detected in rendered DOM.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {report.a11yIssues.map((issue, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{issue.rule}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              issue.severity === 'Critical'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {issue.severity} ({issue.count})
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 dark:text-slate-400">{issue.detail}</p>
                        {issue.samples.length > 0 && (
                          <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-500">
                            {issue.samples.map((s, sIdx) => (
                              <div key={sIdx} className="truncate bg-white px-2 py-1 rounded border border-slate-200 dark:bg-slate-900 dark:border-slate-800">
                                {s}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SEO Metadata */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                  <Search className="h-4 w-4 text-sky-500" />
                  SEO &amp; Social Metadata Checklist
                </h2>
                <div className="space-y-2.5">
                  {report.seoChecks.map((chk, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
                    >
                      {chk.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{chk.rule}</div>
                        <div className="text-slate-500 truncate">{chk.value}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Checked Links & Images Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Checked Links &amp; Image Assets ({report.resources.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Live HTTP status verification for up to 25 links and 15 images rendered on the page.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                  {(['all', 'broken'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setResourceFilter(f)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
                        resourceFilter === f
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {f === 'all' ? `All (${report.resources.length})` : `Broken (${report.summary.brokenCount})`}
                    </button>
                  ))}
                </div>
              </div>

              {visibleResources.length === 0 ? (
                <div className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-950">
                  {resourceFilter === 'broken'
                    ? 'Zero broken links or failed images detected!'
                    : 'No external HTTP(s) links or images found on this page.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <tr>
                        <th className="py-2 pr-3 font-medium">Type</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 pr-3 font-medium">Label / Alt</th>
                        <th className="py-2 pr-3 font-medium">Target URL</th>
                        <th className="py-2 font-medium text-right">Latency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {visibleResources.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                              {item.kind === 'image' ? (
                                <ImageIcon className="h-3.5 w-3.5 text-violet-500" />
                              ) : (
                                <Link2 className="h-3.5 w-3.5 text-sky-500" />
                              )}
                              {item.kind}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            {item.ok ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                {item.status} OK
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                {item.status || item.error || 'ERR'}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 max-w-[180px] truncate text-slate-700 dark:text-slate-300">
                            {item.label || '-'}
                          </td>
                          <td className="py-2.5 pr-3 max-w-[300px] truncate">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                              {item.url}
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </td>
                          <td className="py-2.5 text-right font-mono text-slate-500 whitespace-nowrap">
                            {item.latencyMs}ms
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}


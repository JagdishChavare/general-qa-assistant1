'use client';

import React, { useState, useEffect, useRef } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateBugReportFromExplanation } from '@/lib/ai-agent';
import {
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  Bug,
  RotateCcw,
  RotateCw,
  RefreshCw,
  Maximize2,
  Loader2,
  Code2,
  ExternalLink,
  ShieldAlert,
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  Columns,
  LayoutGrid,
  Lock,
} from 'lucide-react';

interface ResponsiveCheck {
  rule: string;
  passed: boolean;
  note: string;
}

interface DeviceReport {
  category: 'Mobile' | 'Tablet' | 'Desktop';
  device: string;
  viewport: string;
  score: number;
  status: 'Pass' | 'Warning' | 'Fail';
  checks: ResponsiveCheck[];
}

interface ResponsiveAuditResult {
  url: string;
  statusCode: number;
  overallScore: number;
  testedAt: string;
  desktopScore: number;
  tabletScore: number;
  mobileScore: number;
  iframeAllowed: boolean;
  playwrightUsed?: boolean;
  runtimeErrors?: string[];
  screenshots?: {
    mobile?: string;
    tablet?: string;
    desktop?: string;
  };
  overflow?: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
  rawSummary: {
    viewportMeta: string;
    mediaQueryCount: number;
    tailwindClassCount: number;
    stylesheetsInspected: number;
    totalImages: number;
    fixedWidthViolations: number;
  };
  devices: DeviceReport[];
  detectedIssues: string[];
}

const VIEWPORT_DIMENSIONS = {
  desktop: { width: '100%', maxWidth: '100%', height: 420, label: 'Desktop (1440×900)' },
  tablet: { width: 768, maxWidth: '100%', height: 460, label: 'Tablet (768×1024)' },
  mobile: { width: 390, maxWidth: '100%', height: 520, label: 'Mobile (390×844)' },
} as const;

export default function CrossBrowserPage() {
  const { addBugReport } = useQA();
  const [urlInput, setUrlInput] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<ResponsiveAuditResult | null>(null);
  const [activePreviewViewport, setActivePreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('mobile');
  const [previewMode, setPreviewMode] = useState<'screenshot' | 'interactive'>('interactive');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [previewLayout, setPreviewLayout] = useState<'single' | 'all'>('single');
  const [interactiveUrl, setInteractiveUrl] = useState<string>('');
  const [addressInput, setAddressInput] = useState<string>('');
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [bugLogged, setBugLogged] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (report?.url) {
      setInteractiveUrl(report.url);
      setAddressInput(report.url);
    }
  }, [report?.url]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PROXY_PAGE_READY' && event.data.url) {
        setInteractiveUrl(event.data.url);
        setAddressInput(event.data.url);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let target = addressInput.trim();
    if (!target) return;
    if (!/^https?:\/\//i.test(target)) {
      if (target.startsWith('/') && interactiveUrl) {
        try {
          const origin = new URL(interactiveUrl).origin;
          target = `${origin}${target}`;
        } catch {
          target = `https://${target}`;
        }
      } else {
        target = `https://${target}`;
      }
    }
    setInteractiveUrl(target);
    setAddressInput(target);
    setIframeKey((prev) => prev + 1);
  };

  const handleReload = () => {
    setIframeKey((prev) => prev + 1);
  };

  const handleBack = () => {
    try {
      iframeRef.current?.contentWindow?.history.back();
    } catch {
      // restricted if cross-origin
    }
  };

  const handleForward = () => {
    try {
      iframeRef.current?.contentWindow?.history.forward();
    } catch {
      // restricted if cross-origin
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(interactiveUrl || report?.url || '');
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // fallback
    }
  };

  const toggleOrientation = () => {
    setOrientation((prev) => (prev === 'portrait' ? 'landscape' : 'portrait'));
  };

  const handleAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a valid target URL (e.g., https://example.com or http://localhost:3000).');
      return;
    }

    setIsAuditing(true);
    setErrorMsg(null);
    setBugLogged(false);

    try {
      const res = await fetch('/api/audit-responsive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = await res.json();
      if (!res.ok) {
        setReport(null);
        setErrorMsg(data.error || `Server audit failed with HTTP ${res.status}.`);
      } else {
        setReport(data as ResponsiveAuditResult);
      }
    } catch (err) {
      setReport(null);
      setErrorMsg(err instanceof Error ? err.message : 'Network error while running responsive audit.');
    } finally {
      setIsAuditing(false);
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
    const issueSummary =
      report.detectedIssues.length > 0
        ? report.detectedIssues.join(' ')
        : `Low responsive score (${report.overallScore}/100) detected during live HTML/CSS audit.`;
    const explanation = `Cross-browser responsive audit for ${report.url} (HTTP ${report.statusCode}) scored Mobile ${report.mobileScore}/100, Tablet ${report.tabletScore}/100, Desktop ${report.desktopScore}/100. Findings: ${issueSummary}`;

    const generated = generateBugReportFromExplanation(
      explanation,
      'Cross-Browser & Responsive Audit',
      `Mobile ${report.mobileScore}/100 | Tablet ${report.tabletScore}/100 | Desktop ${report.desktopScore}/100`
    );

    addBugReport({
      ...generated,
      severity: report.mobileScore < 60 || report.overallScore < 60 ? 'Critical' : generated.severity,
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

  const getStatusBadge = (status: DeviceReport['status']) => {
    if (status === 'Pass') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" /> Pass
        </span>
      );
    }
    if (status === 'Warning') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5" /> Warning
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
        <XCircle className="h-3.5 w-3.5" /> Fail
      </span>
    );
  };

  const getCategoryIcon = (category: DeviceReport['category']) => {
    if (category === 'Mobile') return <Smartphone className="h-5 w-5 text-indigo-500" />;
    if (category === 'Tablet') return <Tablet className="h-5 w-5 text-violet-500" />;
    return <Monitor className="h-5 w-5 text-sky-500" />;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Maximize2 className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              Live Cross-Browser &amp; Responsive Audit
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Server-side inspection of real HTML, viewport tags, external CSS stylesheets, media queries, and layout constraints.
            </p>
          </div>
          {report && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
                {bugLogged ? 'Defect Logged to Tracker' : 'Log Responsive Defect'}
              </button>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleAudit}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <label
            htmlFor="responsive-url-input"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
          >
            Target Page URL (public site or localhost)
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="responsive-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com or http://localhost:3000"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={isAuditing}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {isAuditing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Inspecting DOM &amp; CSS...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run Live Audit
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
        {!report && !isAuditing && !errorMsg && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <Maximize2 className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-200">
              Enter any URL to inspect real responsive readiness
            </h2>
            <p className="mx-auto mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
              The server fetches the target HTML and linked stylesheets directly, checking mobile viewport metadata,
              CSS <code className="text-xs">@media</code> breakpoints, Flexbox/Grid usage, fixed-pixel overflow risks, and frame headers.
            </p>
          </div>
        )}

        {/* Results */}
        {report && (
          <div className="space-y-6">
            {/* Score Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className={`rounded-xl border p-4 ${getScoreBg(report.overallScore)}`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Overall Score
                </div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.overallScore)}`}>
                  {report.overallScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  HTTP {report.statusCode} · {new Date(report.testedAt).toLocaleTimeString()}
                </div>
              </div>

              <div className={`rounded-xl border p-4 ${getScoreBg(report.mobileScore)}`}>
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>Mobile Readiness</span>
                  <Smartphone className="h-4 w-4 text-indigo-500" />
                </div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.mobileScore)}`}>
                  {report.mobileScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">iOS Safari / Android Chrome</div>
              </div>

              <div className={`rounded-xl border p-4 ${getScoreBg(report.tabletScore)}`}>
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>Tablet Readiness</span>
                  <Tablet className="h-4 w-4 text-violet-500" />
                </div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.tabletScore)}`}>
                  {report.tabletScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">iPadOS / 768px–1024px</div>
              </div>

              <div className={`rounded-xl border p-4 ${getScoreBg(report.desktopScore)}`}>
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>Desktop Readiness</span>
                  <Monitor className="h-4 w-4 text-sky-500" />
                </div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.desktopScore)}`}>
                  {report.desktopScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">Chrome / Firefox / Edge / Safari</div>
              </div>
            </div>

            {/* Raw Measured Telemetry */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-indigo-500" />
                  Live Parsed HTML &amp; CSS Telemetry
                </h2>
                <a
                  href={report.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {report.url}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Stylesheets Checked</div>
                  <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {report.rawSummary.stylesheetsInspected}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">@media Rules</div>
                  <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {report.rawSummary.mediaQueryCount}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Responsive Classes</div>
                  <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {report.rawSummary.tailwindClassCount}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">&lt;img&gt; Elements</div>
                  <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {report.rawSummary.totalImages}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Fixed-Width Risks</div>
                  <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {report.rawSummary.fixedWidthViolations}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="text-xs text-slate-500">Iframe Embedding</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    {report.iframeAllowed ? 'Allowed' : 'Blocked by Headers'}
                  </div>
                </div>
              </div>
              <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Viewport Meta: </span>
                <code>{report.rawSummary.viewportMeta}</code>
              </div>
            </div>

            {/* Detected Issues */}
            {report.detectedIssues.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
                <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Detected Responsive &amp; Compatibility Issues ({report.detectedIssues.length})
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800 dark:text-amber-300">
                  {report.detectedIssues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Device & Browser Breakdown */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {report.devices.map((dev) => (
                <div
                  key={`${dev.category}-${dev.device}`}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
                        {getCategoryIcon(dev.category)}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{dev.device}</h3>
                        <p className="text-xs text-slate-500">
                          {dev.category} · {dev.viewport}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-bold ${getScoreColor(dev.score)}`}>{dev.score}</span>
                      {getStatusBadge(dev.status)}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {dev.checks.map((chk, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs">
                        {chk.passed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                        )}
                        <div>
                          <div className="font-medium text-slate-800 dark:text-slate-200">{chk.rule}</div>
                          <div className="text-slate-500 dark:text-slate-400">{chk.note}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Runtime JS / Console Errors from Headless Browser */}
            {report.runtimeErrors && report.runtimeErrors.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/50 dark:bg-rose-950/20">
                <h2 className="text-sm font-semibold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  Runtime Browser Errors Captured ({report.runtimeErrors.length})
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs font-mono text-rose-800 dark:text-rose-300">
                  {report.runtimeErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Live Viewport Preview */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              {/* Header & Controls */}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Interactive Multi-Viewport Device Studio
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400">
                      <Sparkles className="h-3 w-3" /> Live &amp; Interactive
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Test live responsive layouts, tap links, and navigate across authentic Mobile, Tablet, and Desktop mockups with security header bypass.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Mode Selector */}
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('interactive')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        previewMode === 'interactive'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Interactive Live View
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('screenshot')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        previewMode === 'screenshot'
                          ? 'bg-slate-900 text-white dark:bg-slate-200 dark:text-slate-900'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      Playwright Screenshot
                    </button>
                  </div>

                  {/* Layout Selector (Single vs Side-by-Side All) */}
                  {previewMode === 'interactive' && (
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                      <button
                        type="button"
                        onClick={() => setPreviewLayout('single')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                          previewLayout === 'single'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white font-semibold'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                        title="Single device view"
                      >
                        Single Device
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewLayout('all')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                          previewLayout === 'all'
                            ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white font-semibold'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                        title="Compare Mobile, Tablet, and Desktop side-by-side"
                      >
                        <Columns className="h-3.5 w-3.5" />
                        All 3 Side-by-Side
                      </button>
                    </div>
                  )}

                  {/* Single Viewport Pickers */}
                  {(previewLayout === 'single' || previewMode === 'screenshot') && (
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                      {(['mobile', 'tablet', 'desktop'] as const).map((vp) => (
                        <button
                          key={vp}
                          type="button"
                          onClick={() => setActivePreviewViewport(vp)}
                          className={`rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition flex items-center gap-1 ${
                            activePreviewViewport === vp
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          {vp === 'mobile' && <Smartphone className="h-3 w-3" />}
                          {vp === 'tablet' && <Tablet className="h-3 w-3" />}
                          {vp === 'desktop' && <Monitor className="h-3 w-3" />}
                          {vp}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Orientation Switcher */}
                  {previewMode === 'interactive' && previewLayout === 'single' && activePreviewViewport !== 'desktop' && (
                    <button
                      type="button"
                      onClick={toggleOrientation}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                      title="Rotate device between Portrait and Landscape"
                    >
                      <RotateCw className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span className="capitalize">{orientation}</span>
                    </button>
                  )}

                  {/* Zoom Controls */}
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                    {([100, 75, 50] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZoomLevel(z)}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                          zoomLevel === z
                            ? 'bg-slate-900 text-white dark:bg-slate-200 dark:text-slate-900'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {z}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Navigation Address Bar (Active in Interactive Mode) */}
              {previewMode === 'interactive' && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950 flex flex-wrap items-center gap-2">
                  {/* History & Reload */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleBack}
                      title="Back in history"
                      className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleForward}
                      title="Forward in history"
                      className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleReload}
                      title="Reload interactive frame"
                      className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Live Address Input Bar */}
                  <form onSubmit={handleAddressSubmit} className="flex-1 min-w-[240px] flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                        <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <input
                        type="text"
                        value={addressInput}
                        onChange={(e) => setAddressInput(e.target.value)}
                        placeholder="Enter URL or subpath (e.g. /products, /login)..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-300 bg-white font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition"
                    >
                      Go
                    </button>
                  </form>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 transition"
                      title="Copy URL"
                    >
                      {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                    </button>

                    <a
                      href={interactiveUrl || report.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 transition"
                      title="Open in new window"
                    >
                      <span>Open Tab</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {/* Status Banner */}
              {previewMode === 'interactive' && (
                <div className="flex items-center justify-between text-xs px-3.5 py-2 bg-emerald-50/80 border border-emerald-200 rounded-lg text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800/40 dark:text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      <strong>Interactive Proxy Active:</strong> X-Frame-Options and CSP headers bypassed. All internal links and form submits are live and navigable!
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                    HTTP 200 · Base injected
                  </span>
                </div>
              )}

              {/* Viewport Canvas Workbench */}
              <div className="rounded-xl border border-slate-200 bg-slate-100/80 p-6 dark:border-slate-800 dark:bg-slate-950/60 overflow-x-auto min-h-[550px] flex justify-center items-start">
                {/* 1. PLAYWRIGHT SCREENSHOT MODE */}
                {previewMode === 'screenshot' && (
                  report.screenshots?.[activePreviewViewport] ? (
                    <div
                      style={{
                        width: VIEWPORT_DIMENSIONS[activePreviewViewport].width,
                        maxWidth: VIEWPORT_DIMENSIONS[activePreviewViewport].maxWidth,
                        transform: zoomLevel !== 100 ? `scale(${zoomLevel / 100})` : undefined,
                        transformOrigin: 'top center',
                      }}
                      className="rounded-xl border border-slate-300 bg-white shadow-xl overflow-hidden dark:border-slate-700 transition-transform duration-200"
                    >
                      <div className="flex items-center justify-between bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <span>{VIEWPORT_DIMENSIONS[activePreviewViewport].label}</span>
                        <div className="flex items-center gap-3">
                          <span>
                            Horizontal Overflow:{' '}
                            <strong className={report.overflow?.[activePreviewViewport] ? 'text-rose-600' : 'text-emerald-600'}>
                              {report.overflow?.[activePreviewViewport] ? `${report.overflow[activePreviewViewport]}px (Issue)` : '0px (Clean)'}
                            </strong>
                          </span>
                        </div>
                      </div>
                      <img
                        src={report.screenshots[activePreviewViewport]}
                        alt={`${activePreviewViewport} rendered screenshot of ${report.url}`}
                        className="w-full h-auto block"
                      />
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-500">
                      <p className="text-sm">No screenshot captured for {activePreviewViewport}.</p>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('interactive')}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        Switch to Interactive Live View
                      </button>
                    </div>
                  )
                )}

                {/* 2. INTERACTIVE SINGLE DEVICE VIEW */}
                {previewMode === 'interactive' && previewLayout === 'single' && (
                  <div
                    className="transition-all duration-300 flex justify-center w-full"
                    style={{
                      transform: zoomLevel !== 100 ? `scale(${zoomLevel / 100})` : undefined,
                      transformOrigin: 'top center',
                    }}
                  >
                    {/* MOBILE MOCKUP */}
                    {activePreviewViewport === 'mobile' && (
                      <div
                        className="relative transition-all duration-300"
                        style={{
                          width: orientation === 'portrait' ? 390 : 844,
                        }}
                      >
                        {/* Device Frame */}
                        <div className="relative rounded-[44px] bg-slate-900 p-3.5 shadow-2xl ring-1 ring-slate-800/80">
                          {/* Top Speaker / Dynamic Island */}
                          {orientation === 'portrait' ? (
                            <div className="absolute left-1/2 top-4 -translate-x-1/2 z-20 flex items-center justify-center pointer-events-none">
                              <div className="h-6 w-28 rounded-full bg-black px-2 flex items-center justify-end">
                                <div className="h-2.5 w-2.5 rounded-full bg-slate-800 ring-1 ring-slate-700/60" />
                              </div>
                            </div>
                          ) : (
                            <div className="absolute top-1/2 left-4 -translate-y-1/2 z-20 flex flex-col items-center justify-center pointer-events-none">
                              <div className="w-6 h-28 rounded-full bg-black py-2 flex flex-col items-center justify-end">
                                <div className="h-2.5 w-2.5 rounded-full bg-slate-800 ring-1 ring-slate-700/60" />
                              </div>
                            </div>
                          )}

                          {/* Inner Screen */}
                          <div
                            className="relative overflow-hidden rounded-[32px] bg-white dark:bg-slate-950"
                            style={{
                              height: orientation === 'portrait' ? 760 : 390,
                            }}
                          >
                            <iframe
                              ref={iframeRef}
                              key={`mobile-${iframeKey}`}
                              src={`/api/proxy-preview?url=${encodeURIComponent(interactiveUrl || report.url)}`}
                              title="Mobile Interactive Preview"
                              className="h-full w-full border-0 bg-white"
                              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                            />
                          </div>

                          {/* Bottom Home Indicator */}
                          <div className="mt-2.5 flex justify-center pointer-events-none">
                            <div
                              className={`${
                                orientation === 'portrait' ? 'w-32' : 'w-48'
                              } h-1 rounded-full bg-slate-500/50`}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TABLET MOCKUP */}
                    {activePreviewViewport === 'tablet' && (
                      <div
                        className="relative transition-all duration-300"
                        style={{
                          width: orientation === 'portrait' ? 768 : 1024,
                        }}
                      >
                        <div className="relative rounded-[32px] bg-slate-900 p-4 shadow-2xl ring-1 ring-slate-800/80">
                          {/* Camera Dot */}
                          <div className="mb-2.5 flex justify-center pointer-events-none">
                            <div className="h-2.5 w-2.5 rounded-full bg-slate-800 ring-1 ring-slate-700/60" />
                          </div>

                          {/* Inner Screen */}
                          <div
                            className="relative overflow-hidden rounded-[20px] bg-white dark:bg-slate-950"
                            style={{
                              height: orientation === 'portrait' ? 880 : 640,
                            }}
                          >
                            <iframe
                              ref={iframeRef}
                              key={`tablet-${iframeKey}`}
                              src={`/api/proxy-preview?url=${encodeURIComponent(interactiveUrl || report.url)}`}
                              title="Tablet Interactive Preview"
                              className="h-full w-full border-0 bg-white"
                              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* DESKTOP MOCKUP */}
                    {activePreviewViewport === 'desktop' && (
                      <div className="relative w-full max-w-6xl transition-all duration-300">
                        <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900 shadow-2xl">
                          {/* Browser Header Bar */}
                          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-4 py-2.5 text-xs text-slate-300">
                            <div className="flex items-center gap-2">
                              <div className="h-3 w-3 rounded-full bg-rose-500/90" />
                              <div className="h-3 w-3 rounded-full bg-amber-500/90" />
                              <div className="h-3 w-3 rounded-full bg-emerald-500/90" />
                            </div>
                            <div className="flex items-center gap-1.5 rounded-md bg-slate-800/80 px-3 py-1 font-mono text-[11px] text-slate-300 border border-slate-700/60 max-w-md truncate">
                              <Lock className="h-3 w-3 text-emerald-400 shrink-0" />
                              <span className="truncate">{interactiveUrl || report.url}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-medium">Desktop (1440 × 900)</div>
                          </div>

                          {/* Inner Screen */}
                          <div className="relative bg-white" style={{ height: 680 }}>
                            <iframe
                              ref={iframeRef}
                              key={`desktop-${iframeKey}`}
                              src={`/api/proxy-preview?url=${encodeURIComponent(interactiveUrl || report.url)}`}
                              title="Desktop Interactive Preview"
                              className="h-full w-full border-0 bg-white"
                              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. INTERACTIVE ALL 3 DEVICES SIDE-BY-SIDE */}
                {previewMode === 'interactive' && previewLayout === 'all' && (
                  <div
                    className="w-full flex flex-col xl:flex-row items-center xl:items-start justify-center gap-8 transition-all duration-300"
                    style={{
                      transform: zoomLevel !== 100 ? `scale(${zoomLevel / 100})` : undefined,
                      transformOrigin: 'top center',
                    }}
                  >
                    {/* Device 1: Mobile (390px) */}
                    <div className="w-[390px] shrink-0">
                      <div className="mb-2 text-center text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1.5">
                        <Smartphone className="h-3.5 w-3.5 text-indigo-600" />
                        Mobile (390 × 844)
                      </div>
                      <div className="relative rounded-[40px] bg-slate-900 p-3 shadow-xl ring-1 ring-slate-800/80">
                        <div className="absolute left-1/2 top-3.5 -translate-x-1/2 z-20 flex items-center justify-center pointer-events-none">
                          <div className="h-5 w-24 rounded-full bg-black px-2 flex items-center justify-end">
                            <div className="h-2 w-2 rounded-full bg-slate-800 ring-1 ring-slate-700/60" />
                          </div>
                        </div>
                        <div className="relative overflow-hidden rounded-[28px] bg-white" style={{ height: 640 }}>
                          <iframe
                            key={`all-mobile-${iframeKey}`}
                            src={`/api/proxy-preview?url=${encodeURIComponent(interactiveUrl || report.url)}`}
                            title="Side-by-side Mobile Preview"
                            className="h-full w-full border-0 bg-white"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          />
                        </div>
                        <div className="mt-2 flex justify-center pointer-events-none">
                          <div className="w-24 h-1 rounded-full bg-slate-500/50" />
                        </div>
                      </div>
                    </div>

                    {/* Device 2: Tablet (540px view) */}
                    <div className="w-[500px] shrink-0">
                      <div className="mb-2 text-center text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1.5">
                        <Tablet className="h-3.5 w-3.5 text-indigo-600" />
                        Tablet (768 × 1024)
                      </div>
                      <div className="relative rounded-[28px] bg-slate-900 p-3 shadow-xl ring-1 ring-slate-800/80">
                        <div className="mb-2 flex justify-center pointer-events-none">
                          <div className="h-2 w-2 rounded-full bg-slate-800 ring-1 ring-slate-700/60" />
                        </div>
                        <div className="relative overflow-hidden rounded-[18px] bg-white" style={{ height: 640 }}>
                          <iframe
                            key={`all-tablet-${iframeKey}`}
                            src={`/api/proxy-preview?url=${encodeURIComponent(interactiveUrl || report.url)}`}
                            title="Side-by-side Tablet Preview"
                            className="h-full w-full border-0 bg-white"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Device 3: Desktop */}
                    <div className="flex-1 min-w-[340px] max-w-xl">
                      <div className="mb-2 text-center text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1.5">
                        <Monitor className="h-3.5 w-3.5 text-indigo-600" />
                        Desktop (Responsive)
                      </div>
                      <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900 shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <div className="h-2.5 w-2.5 rounded-full bg-rose-500/90" />
                            <div className="h-2.5 w-2.5 rounded-full bg-amber-500/90" />
                            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/90" />
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 truncate max-w-xs">{interactiveUrl || report.url}</span>
                        </div>
                        <div className="relative bg-white" style={{ height: 640 }}>
                          <iframe
                            key={`all-desktop-${iframeKey}`}
                            src={`/api/proxy-preview?url=${encodeURIComponent(interactiveUrl || report.url)}`}
                            title="Side-by-side Desktop Preview"
                            className="h-full w-full border-0 bg-white"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

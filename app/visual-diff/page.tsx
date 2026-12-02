'use client';

import React, { useState, useRef } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateBugReportFromExplanation } from '@/lib/ai-agent';
import {
  Layers,
  Sparkles,
  Sliders,
  Columns,
  Eye,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Bug,
  RotateCcw,
  Loader2,
  Monitor,
  Smartphone,
  ExternalLink,
  ArrowRight,
  Split,
} from 'lucide-react';

interface PageSnapshot {
  url: string;
  title: string;
  scrollWidth: number;
  scrollHeight: number;
  imageCount: number;
  interactiveCount: number;
  screenshotDataUrl: string;
}

interface VisualDiffResult {
  base: PageSnapshot;
  compare: PageSnapshot;
  viewport: 'desktop' | 'mobile';
  visualMatchScore: number;
  status: string;
  discrepancies: { type: 'critical' | 'warn' | 'info'; title: string; detail: string }[];
  testedAt: string;
}

export default function VisualDiffPage() {
  const { addBugReport } = useQA();

  const [baseUrl, setBaseUrl] = useState('');
  const [compareUrl, setCompareUrl] = useState('');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [isComparing, setIsComparing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<VisualDiffResult | null>(null);
  const [viewMode, setViewMode] = useState<'slider' | 'side-by-side' | 'overlay'>('slider');
  const [sliderPosition, setSliderPosition] = useState(50); // percentage
  const [overlayOpacity, setOverlayOpacity] = useState(50); // percentage
  const [bugLogged, setBugLogged] = useState(false);
  const [cachedResults, setCachedResults] = useState<{
    desktop?: VisualDiffResult;
    mobile?: VisualDiffResult;
  }>({});

  const containerRef = useRef<HTMLDivElement>(null);

  const presets = [
    {
      label: 'Localhost (3000 vs 3005)',
      base: 'http://localhost:3000',
      compare: 'http://localhost:3005',
    },
    {
      label: 'Example.com vs Wikipedia',
      base: 'https://example.com',
      compare: 'https://en.wikipedia.org',
    },
    {
      label: 'Staging vs Production Demo',
      base: 'https://example.com',
      compare: 'https://example.com',
    },
  ];

  const normalizeUrlKey = (u: string) => u.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');

  const executeCompare = async (bUrl: string, cUrl: string, targetVp: 'desktop' | 'mobile') => {
    const trimmedBase = bUrl.trim();
    const trimmedCompare = cUrl.trim();
    if (!trimmedBase || !trimmedCompare) {
      setErrorMsg('Please specify both Base URL and Compare URL.');
      return;
    }

    setIsComparing(true);
    setErrorMsg(null);
    setBugLogged(false);

    try {
      const res = await fetch('/api/visual-diff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base: trimmedBase, compare: trimmedCompare, viewport: targetVp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setErrorMsg(data.error || 'Visual comparison failed.');
      } else {
        const visualData = data as VisualDiffResult;
        setResult(visualData);
        setCachedResults((prev) => ({
          ...prev,
          [targetVp]: visualData,
        }));
      }
    } catch (err) {
      setResult(null);
      setErrorMsg(err instanceof Error ? err.message : 'Network error during visual diff.');
    } finally {
      setIsComparing(false);
    }
  };

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeCompare(baseUrl, compareUrl, viewport);
  };

  const handleViewportSwitch = async (newVp: 'desktop' | 'mobile') => {
    setViewport(newVp);

    const cleanBase = normalizeUrlKey(baseUrl);
    const cleanCompare = normalizeUrlKey(compareUrl);

    const cached = cachedResults[newVp];
    const cachedBase = cached?.base?.url ? normalizeUrlKey(cached.base.url) : '';
    const cachedCompare = cached?.compare?.url ? normalizeUrlKey(cached.compare.url) : '';

    if (cached && cachedBase === cleanBase && cachedCompare === cleanCompare) {
      setResult(cached);
    } else if (result || (baseUrl.trim() && compareUrl.trim())) {
      await executeCompare(baseUrl, compareUrl, newVp);
    }
  };

  const handleReset = () => {
    setBaseUrl('');
    setCompareUrl('');
    setResult(null);
    setCachedResults({});
    setErrorMsg(null);
    setBugLogged(false);
  };

  const handleLogDefect = () => {
    if (!result) return;
    const disc = result.discrepancies.map((d) => `${d.title}: ${d.detail}`).join(' | ');
    const explanation = `Visual regression detected between ${result.base.url} and ${result.compare.url} on ${result.viewport} viewport. Visual Match Score: ${result.visualMatchScore}%. Findings: ${disc || 'Layout discrepancies detected.'}`;

    const generated = generateBugReportFromExplanation(
      explanation,
      'Visual Regression QA',
      `${result.viewport.toUpperCase()} - Visual Diff`
    );

    addBugReport({
      ...generated,
      severity: result.visualMatchScore < 70 ? 'Critical' : 'Major',
    });
    setBugLogged(true);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 70) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  return (
    <DashboardLayout pageTitle="AI Visual Regression & UI Diff">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Split className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              AI Visual UI Diff &amp; Layout Shift Comparator
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Renders Base and Compare URLs in headless Chrome, computes pixel &amp; DOM layout differences, and provides an interactive swipe slider.
            </p>
          </div>
          {result && (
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
                {bugLogged ? 'Defect Logged to Tracker' : 'Log Visual Regression Defect'}
              </button>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleCompare}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Target URLs to Compare
            </span>
            <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-500">
              <span>Samples:</span>
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setBaseUrl(p.base);
                    setCompareUrl(p.compare);
                    setCachedResults({});
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-indigo-600 font-medium dark:bg-slate-800"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Base URL (Reference / Production / Staging) *
              </label>
              <input
                type="text"
                required
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                  setCachedResults({});
                }}
                placeholder="https://production.example.com"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Compare URL (PR Branch / Localhost / New Release) *
              </label>
              <input
                type="text"
                required
                value={compareUrl}
                onChange={(e) => {
                  setCompareUrl(e.target.value);
                  setCachedResults({});
                }}
                placeholder="https://staging.example.com or http://localhost:3000"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            {/* Viewport switch */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Viewport:</span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                <button
                  type="button"
                  disabled={isComparing}
                  onClick={() => handleViewportSwitch('desktop')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    viewport === 'desktop'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  Desktop (1440px)
                </button>
                <button
                  type="button"
                  disabled={isComparing}
                  onClick={() => handleViewportSwitch('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    viewport === 'mobile'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Mobile (390px)
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isComparing || !baseUrl.trim() || !compareUrl.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {isComparing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Rendering Both &amp; Comparing ({viewport})...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run AI Visual Diff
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
        {!result && !isComparing && !errorMsg && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <Layers className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-200">
              Compare any two environments for visual regressions
            </h2>
            <p className="mx-auto mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
              Headless Chromium captures pixel-accurate screenshots and analyzes layout shifts, height variance, missing images, and button element counts.
            </p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-6">
            {/* Active Profile & Quick Switch Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 dark:border-indigo-900/40 dark:bg-indigo-950/20">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-indigo-950 dark:text-indigo-200">
                <span className="font-semibold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider text-[11px]">
                  Active Profile:
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-semibold text-slate-800 shadow-xs dark:bg-slate-800 dark:text-white">
                  {result.viewport === 'mobile' ? (
                    <>
                      <Smartphone className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                      Mobile Profile (390 × 844 · Touch Device)
                    </>
                  ) : (
                    <>
                      <Monitor className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                      Desktop Profile (1440 × 900 · Standard Desktop)
                    </>
                  )}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500 dark:text-slate-400">
                  Audited at {new Date(result.testedAt).toLocaleTimeString()}
                </span>
              </div>

              {/* Viewport quick switcher */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-500">Device Switcher:</span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    disabled={isComparing}
                    onClick={() => handleViewportSwitch('desktop')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      result.viewport === 'desktop'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Monitor className="h-3 w-3" /> Desktop
                  </button>
                  <button
                    type="button"
                    disabled={isComparing}
                    onClick={() => handleViewportSwitch('mobile')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      result.viewport === 'mobile'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Smartphone className="h-3 w-3" /> Mobile
                  </button>
                </div>
              </div>
            </div>

            {/* Score & Metrics Banner */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Visual Match Score</div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(result.visualMatchScore)}`}>
                  {result.visualMatchScore}%
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {result.status}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Document Height Diff</div>
                <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {Math.abs(result.base.scrollHeight - result.compare.scrollHeight)}px
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Base: {result.base.scrollHeight}px · Compare: {result.compare.scrollHeight}px
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Images Rendered</div>
                <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {result.base.imageCount} vs {result.compare.imageCount}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {result.base.imageCount === result.compare.imageCount ? 'Image count matches' : 'Image count mismatch'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Interactive Controls</div>
                <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {result.base.interactiveCount} vs {result.compare.interactiveCount}
                </div>
                <div className="mt-1 text-xs text-slate-500">Buttons, links, and form inputs</div>
              </div>
            </div>

            {/* Discrepancy Warnings */}
            {result.discrepancies.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
                <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Detected Visual Discrepancies ({result.discrepancies.length})
                </h2>
                <div className="mt-2 space-y-2">
                  {result.discrepancies.map((d, i) => (
                    <div key={i} className="text-xs text-amber-800 dark:text-amber-300">
                      <strong>{d.title}:</strong> {d.detail}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Visual Comparison Viewer */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Interactive Comparison Viewer
                  </h2>
                  <p className="text-xs text-slate-500">
                    Switch viewing modes to spot subtle layout shifts, misalignments, or missing content.
                  </p>
                </div>

                {/* View Mode Tabs */}
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                  <button
                    type="button"
                    onClick={() => setViewMode('slider')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      viewMode === 'slider'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    Split Swipe Slider
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('side-by-side')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      viewMode === 'side-by-side'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Columns className="h-3.5 w-3.5" />
                    Side-by-Side
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('overlay')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      viewMode === 'overlay'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Onion Skin Overlay
                  </button>
                </div>
              </div>

              {/* Mode 1: Split Swipe Slider */}
              {viewMode === 'slider' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 px-2">
                    <span className="font-semibold text-indigo-600">◀ Base ({result.base.url.slice(0, 35)}...)</span>
                    <span>Drag slider to reveal differences ({sliderPosition}%)</span>
                    <span className="font-semibold text-rose-600">Compare ({result.compare.url.slice(0, 35)}...) ▶</span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderPosition}
                    onChange={(e) => setSliderPosition(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />

                  <div
                    ref={containerRef}
                    className={`relative rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-950 select-none ${
                      result.viewport === 'mobile' ? 'max-w-[420px] mx-auto shadow-md ring-1 ring-slate-200 dark:ring-slate-800' : 'w-full'
                    }`}
                    style={{ height: result.viewport === 'mobile' ? 680 : 540 }}
                  >
                    {/* Compare Image (underneath) */}
                    <img
                      src={result.compare.screenshotDataUrl}
                      alt="Compare"
                      className="absolute inset-0 w-full h-full object-contain"
                    />

                    {/* Base Image (clipped on top) */}
                    <div
                      className="absolute inset-0 overflow-hidden border-r-2 border-indigo-500 shadow-xl"
                      style={{ width: `${sliderPosition}%` }}
                    >
                      <img
                        src={result.base.screenshotDataUrl}
                        alt="Base"
                        className="absolute inset-0 h-full object-contain"
                        style={{ width: containerRef.current?.clientWidth || '100%', maxWidth: 'none' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Mode 2: Side-by-Side */}
              {viewMode === 'side-by-side' && (
                <div className={`grid grid-cols-1 ${result.viewport === 'mobile' ? 'md:grid-cols-2 max-w-3xl mx-auto' : 'md:grid-cols-2'} gap-4`}>
                  <div className="rounded-lg border border-slate-300 overflow-hidden bg-slate-50 dark:border-slate-700">
                    <div className="bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 flex items-center justify-between dark:bg-slate-800 dark:text-slate-300">
                      <span>Base (Reference)</span>
                      <span className="font-mono text-[11px] truncate max-w-xs">{result.base.url}</span>
                    </div>
                    <img
                      src={result.base.screenshotDataUrl}
                      alt="Base Screenshot"
                      className="w-full h-auto block"
                    />
                  </div>

                  <div className="rounded-lg border border-slate-300 overflow-hidden bg-slate-50 dark:border-slate-700">
                    <div className="bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 flex items-center justify-between dark:bg-slate-800 dark:text-slate-300">
                      <span>Compare (Candidate)</span>
                      <span className="font-mono text-[11px] truncate max-w-xs">{result.compare.url}</span>
                    </div>
                    <img
                      src={result.compare.screenshotDataUrl}
                      alt="Compare Screenshot"
                      className="w-full h-auto block"
                    />
                  </div>
                </div>
              )}

              {/* Mode 3: Onion Skin Overlay */}
              {viewMode === 'overlay' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 px-2">
                    <span>Base (0%)</span>
                    <span>Compare Layer Opacity: {overlayOpacity}%</span>
                    <span>Compare (100%)</span>
                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={overlayOpacity}
                    onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />

                  <div
                    className={`relative rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-950 select-none ${
                      result.viewport === 'mobile' ? 'max-w-[420px] mx-auto shadow-md ring-1 ring-slate-200 dark:ring-slate-800' : 'w-full'
                    }`}
                    style={{ height: result.viewport === 'mobile' ? 680 : 540 }}
                  >
                    <img
                      src={result.base.screenshotDataUrl}
                      alt="Base"
                      className="absolute inset-0 w-full h-full object-contain"
                    />
                    <img
                      src={result.compare.screenshotDataUrl}
                      alt="Compare"
                      className="absolute inset-0 w-full h-full object-contain transition-opacity duration-150"
                      style={{ opacity: overlayOpacity / 100 }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}


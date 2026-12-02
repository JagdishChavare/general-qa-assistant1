'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateBugReportFromExplanation } from '@/lib/ai-agent';
import {
  Zap,
  Globe,
  Smartphone,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Bug,
  Check,
  HardDrive,
  FileCode,
  Loader2,
  Server,
} from 'lucide-react';

interface VitalsMetric {
  name: string;
  acronym: string;
  value: string;
  status: 'Good' | 'Needs Improvement' | 'Poor';
  target: string;
  description: string;
}

interface AuditResult {
  url: string;
  pageTitle: string;
  statusCode: number;
  device: 'mobile' | 'desktop';
  overallScore: number;
  testedAt: string;
  playwrightUsed?: boolean;
  runtimeErrors?: string[];
  failedRequests?: { url: string; status: string }[];
  browserTimings?: {
    fcpSec: number | null;
    lcpSec: number | null;
    cls: number | null;
    domContentLoadedMs: number | null;
    loadEventMs: number | null;
    liveResourceCount: number | null;
  };
  measuredMetrics: {
    ttfbMs: number;
    totalFetchMs: number;
    htmlKb: number;
    contentType: string;
    contentEncoding: string;
    cacheControl: string;
    serverHeader: string;
    totalAssetRequests: number;
    scriptCount: number;
    externalScriptCount: number;
    renderBlockingCount: number;
    stylesheetCount: number;
    imageCount: number;
    imagesWithoutLazyCount: number;
    imagesWithoutDimensionsCount: number;
  };
  vitals: VitalsMetric[];
  diagnostics: {
    type: 'pass' | 'warn' | 'fail';
    title: string;
    detail: string;
  }[];
}

export default function PageSpeedPage() {
  const { addBugReport } = useQA();

  const [url, setUrl] = useState('');
  const [device, setDevice] = useState<'mobile' | 'desktop'>('desktop');
  const [isAuditing, setIsAuditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [bugLogged, setBugLogged] = useState(false);
  const [cachedResults, setCachedResults] = useState<{
    desktop?: AuditResult;
    mobile?: AuditResult;
  }>({});

  const presets = [
    { label: 'Example.com', url: 'https://example.com' },
    { label: 'Wikipedia', url: 'https://en.wikipedia.org' },
    { label: 'GitHub', url: 'https://github.com' },
    { label: 'Localhost (3000)', url: 'http://localhost:3000' },
  ];

  const executeAudit = async (targetUrl: string, targetDevice: 'desktop' | 'mobile') => {
    const trimmed = targetUrl.trim();
    if (!trimmed) return;

    setIsAuditing(true);
    setErrorMsg(null);
    setBugLogged(false);

    try {
      const res = await fetch('/api/audit-speed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed, device: targetDevice }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to audit target URL.');
        setResult(null);
      } else {
        setResult(data);
        setCachedResults((prev) => ({
          ...prev,
          [targetDevice]: data,
        }));
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error while running server audit.');
      setResult(null);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleDeviceSwitch = async (newDevice: 'desktop' | 'mobile') => {
    setDevice(newDevice);

    const cleanUrl = url.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
    const cached = cachedResults[newDevice];
    const cachedUrl = cached?.url?.replace(/^https?:\/\//i, '').replace(/\/$/, '');

    if (cached && cachedUrl === cleanUrl) {
      setResult(cached);
    } else if (result || url.trim()) {
      await executeAudit(url.trim(), newDevice);
    }
  };

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeAudit(url, device);
  };

  const handleLogPerformanceDefect = () => {
    if (!result) return;

    const issues = result.diagnostics
      .filter((d) => d.type !== 'pass')
      .map((d) => `${d.title}: ${d.detail}`)
      .join(' | ');

    const explanation = `Performance audit findings on ${result.url} (${result.device}). Overall score ${result.overallScore}/100. Measured TTFB is ${result.measuredMetrics.ttfbMs}ms, HTML size is ${result.measuredMetrics.htmlKb} KB, and ${result.measuredMetrics.renderBlockingCount} render-blocking scripts detected. ${issues}`;

    const generatedBug = generateBugReportFromExplanation(
      explanation,
      result.pageTitle || 'Web Application',
      `${result.device.toUpperCase()} - Live Audit`
    );

    addBugReport(generatedBug);
    setBugLogged(true);
    setTimeout(() => setBugLogged(false), 3000);
  };

  return (
    <DashboardLayout pageTitle="Page Speed & Performance Audit">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Zap className="w-3 h-3 text-emerald-600" />
              Live Network & DOM Performance Auditor
            </span>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
              Real Server-Side Inspection
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Page Speed & Performance Audit
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Fetches live HTTP response headers, measures real TTFB & DOM weight, and checks render-blocking scripts and caching rules.
          </p>
        </div>
      </div>

      {/* Target URL Input Form */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs mb-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Target URL & Device Profile
            </h2>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-500">
            <span>Test URLs:</span>
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setUrl(p.url)}
                className="text-blue-600 hover:text-blue-800 hover:underline px-1.5 py-0.5 bg-blue-50 rounded text-[11px]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleRunAudit} className="space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1">
              <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com or http://localhost:3000"
                className="w-full pl-10 pr-4 py-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            {/* Device Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => handleDeviceSwitch('desktop')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  device === 'desktop'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeviceSwitch('mobile')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  device === 'mobile'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={isAuditing || !url.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition-colors shrink-0 disabled:opacity-50"
            >
              {isAuditing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Inspecting Live URL...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>⚡ Audit Page Speed</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 mb-6 flex items-start gap-2.5">
          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Audit Failed</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!result && !isAuditing && !errorMsg && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            No Page Speed Audit Run Yet
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
            Enter a live website URL or localhost link above and click <span className="font-semibold text-blue-600">Audit Page Speed</span>. Our backend will fetch the live page, measure TTFB, parse the DOM, and score real performance diagnostics.
          </p>
        </div>
      )}

      {/* Real Audit Output Results */}
      {result && (
        <div className="space-y-6">
          {/* Top Score Summary Banner */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-5">
              <div
                className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center font-extrabold text-2xl shrink-0 shadow-xs border-2 ${
                  result.overallScore >= 90
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-400'
                    : result.overallScore >= 50
                    ? 'bg-amber-50 text-amber-700 border-amber-400'
                    : 'bg-rose-50 text-rose-700 border-rose-400'
                }`}
              >
                <span>{result.overallScore}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
                  / 100
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Live Audit Score
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      result.overallScore >= 90
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    HTTP {result.statusCode} • {result.overallScore >= 90 ? 'FAST' : 'NEEDS OPTIMIZATION'}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                      result.device === 'mobile'
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}
                  >
                    {result.device === 'mobile' ? (
                      <>
                        <Smartphone className="w-3 h-3 text-indigo-600" />
                        <span>Mobile (390×844)</span>
                      </>
                    ) : (
                      <>
                        <Monitor className="w-3 h-3 text-sky-600" />
                        <span>Desktop (1440×900)</span>
                      </>
                    )}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-800 truncate max-w-lg">
                  {result.pageTitle}
                </p>
                <p className="text-[11px] font-mono text-slate-500 truncate max-w-lg mt-0.5">
                  {result.url} • Audited on {result.device} at {result.testedAt}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Quick switch between Desktop & Mobile view in results */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => handleDeviceSwitch('desktop')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    device === 'desktop'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeviceSwitch('mobile')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    device === 'mobile'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleLogPerformanceDefect}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200 transition-colors"
              >
                {bugLogged ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Logged to Bug Queue!</span>
                  </>
                ) : (
                  <>
                    <Bug className="w-3.5 h-3.5 text-rose-600" />
                    <span>Auto-Create Performance Bug</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 4 Vitals Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {result.vitals.map((metric) => {
              const statusColor =
                metric.status === 'Good'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : metric.status === 'Needs Improvement'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200';

              return (
                <div
                  key={metric.acronym}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                        {metric.acronym}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusColor}`}>
                        {metric.status}
                      </span>
                    </div>

                    <p className="text-2xl font-extrabold text-slate-900 mt-2">
                      {metric.value}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 mt-0.5">
                      {metric.name}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {metric.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Target SLA:</span>
                    <strong className="text-slate-700">{metric.target}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Measured DOM & Header Details + Diagnostics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Measured Live Server & DOM Stats */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Measured HTTP & DOM Telemetry
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-slate-900">
                    {result.measuredMetrics.htmlKb} KB HTML
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-semibold text-slate-700">Total Fetch Time</span>
                    <span className="font-mono font-bold text-slate-900">{result.measuredMetrics.totalFetchMs} ms</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-semibold text-slate-700">Content-Encoding</span>
                    <span className="font-mono font-bold text-slate-900">{result.measuredMetrics.contentEncoding}</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-semibold text-slate-700">Scripts (Render-Blocking)</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.measuredMetrics.scriptCount} total ({result.measuredMetrics.renderBlockingCount} blocking)
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-semibold text-slate-700">Stylesheets (&lt;link&gt;)</span>
                    <span className="font-mono font-bold text-slate-900">{result.measuredMetrics.stylesheetCount} CSS files</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="font-semibold text-slate-700">Images (&lt;img&gt;)</span>
                    <span className="font-mono font-bold text-slate-900">
                      {result.measuredMetrics.imageCount} total ({result.measuredMetrics.imagesWithoutLazyCount} no lazy)
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Initial DOM Asset References</span>
                <span className="font-bold text-slate-800">{result.measuredMetrics.totalAssetRequests} requests</span>
              </div>
            </div>

            {/* Right: QA Diagnostics Checklist */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Live Diagnostic Findings
                  </h3>
                </div>
                <span className="text-xs text-slate-400">Real Response Check</span>
              </div>

              <div className="space-y-3">
                {result.diagnostics.map((diag, idx) => {
                  const icon =
                    diag.type === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : diag.type === 'warn' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    );

                  return (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50/70 rounded-xl border border-slate-200 text-xs flex items-start gap-2.5"
                    >
                      {icon}
                      <div>
                        <p className="font-bold text-slate-800 leading-snug">{diag.title}</p>
                        <p className="text-slate-500 mt-0.5 leading-relaxed">{diag.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Runtime JS & Network Failures (Playwright) */}
          {((result.runtimeErrors && result.runtimeErrors.length > 0) ||
            (result.failedRequests && result.failedRequests.length > 0)) && (
            <div className="bg-white rounded-2xl border border-rose-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
                <XCircle className="w-4 h-4" />
                Runtime Console &amp; Network Failures (Headless Chrome)
              </div>
              {result.runtimeErrors && result.runtimeErrors.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    JavaScript / Console Errors ({result.runtimeErrors.length})
                  </p>
                  <ul className="space-y-1 text-xs font-mono text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-100">
                    {result.runtimeErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.failedRequests && result.failedRequests.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-1.5">
                    Failed Network Requests ({result.failedRequests.length})
                  </p>
                  <ul className="space-y-1 text-xs font-mono text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-100">
                    {result.failedRequests.map((req, i) => (
                      <li key={i} className="truncate">
                        [{req.status}] {req.url}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

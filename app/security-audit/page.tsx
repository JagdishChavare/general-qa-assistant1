'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateBugReportFromExplanation } from '@/lib/ai-agent';
import {
  ShieldCheck,
  ShieldAlert,
  Globe,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Bug,
  Sparkles,
  Loader2,
  RotateCcw,
  Cookie as CookieIcon,
  Server,
  ExternalLink,
  Info,
} from 'lucide-react';

interface SecurityHeaderCheck {
  header: string;
  name: string;
  present: boolean;
  value: string | null;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
  status: 'Pass' | 'Warning' | 'Fail';
  recommendation: string;
  description: string;
}

interface CookieCheck {
  name: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string;
  hasIssues: boolean;
  raw: string;
}

interface SecurityAuditResult {
  url: string;
  statusCode: number;
  testedAt: string;
  latencyMs: number;
  isHttps: boolean;
  overallScore: number;
  rating: string;
  serverHeader: string;
  headerChecks: SecurityHeaderCheck[];
  cookieChecks: CookieCheck[];
  mixedContentAssets: string[];
  detectedVulnerabilities: string[];
}

export default function SecurityAuditPage() {
  const { addBugReport } = useQA();
  const [urlInput, setUrlInput] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<SecurityAuditResult | null>(null);
  const [bugLogged, setBugLogged] = useState(false);

  const presets = [
    { label: 'Example.com', url: 'https://example.com' },
    { label: 'GitHub', url: 'https://github.com' },
    { label: 'Wikipedia', url: 'https://en.wikipedia.org' },
    { label: 'Localhost (3000)', url: 'http://localhost:3000' },
  ];

  const handleAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a valid target URL.');
      return;
    }

    setIsAuditing(true);
    setErrorMsg(null);
    setBugLogged(false);

    try {
      const res = await fetch('/api/audit-security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReport(null);
        setErrorMsg(data.error || `Security audit failed with HTTP ${res.status}.`);
      } else {
        setReport(data as SecurityAuditResult);
      }
    } catch (err) {
      setReport(null);
      setErrorMsg(err instanceof Error ? err.message : 'Network error during security audit.');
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
    const issues = report.detectedVulnerabilities.join(' | ');
    const explanation = `Security audit on ${report.url} scored ${report.overallScore}/100 (${report.rating}). Missing headers or security risks detected: ${issues}`;

    const generated = generateBugReportFromExplanation(
      explanation,
      'Application Security QA',
      report.isHttps ? 'HTTPS - Production Check' : 'Insecure HTTP'
    );

    addBugReport({
      ...generated,
      severity: report.overallScore < 50 || !report.isHttps ? 'Critical' : 'Major',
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

  return (
    <DashboardLayout pageTitle="Security Headers & SSL Audit">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              Security Headers, SSL &amp; Cookie Vulnerability Audit
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Live inspection of HSTS, CSP, X-Frame-Options, MIME-sniffing protection, cookie security flags, and information leakage.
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
                {bugLogged ? 'Defect Logged to Tracker' : 'Log Security Vulnerability'}
              </button>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleAudit}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="security-url"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Target Endpoint URL (public site or localhost)
            </label>
            <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-500">
              <span>Samples:</span>
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setUrlInput(p.url)}
                  className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-indigo-600 font-medium dark:bg-slate-800"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="security-url"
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
                  Inspecting Headers &amp; TLS...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run Security Audit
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
            <ShieldCheck className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-800 dark:text-slate-200">
              Scan any web application for production security readiness
            </h2>
            <p className="mx-auto mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
              Audits HTTP Strict Transport Security (HSTS), Content-Security-Policy (CSP), Clickjacking defenses (X-Frame-Options),
              cookie flags (<code className="text-xs">Secure</code>, <code className="text-xs">HttpOnly</code>, <code className="text-xs">SameSite</code>), and sensitive server information leaks.
            </p>
          </div>
        )}

        {/* Results */}
        {report && (
          <div className="space-y-6">
            {/* Top Score Banner */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className={`rounded-xl border p-4 ${getScoreBg(report.overallScore)}`}>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Security Score</div>
                <div className={`mt-1 text-3xl font-bold ${getScoreColor(report.overallScore)}`}>
                  {report.overallScore}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {report.rating}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <span>TLS / HTTPS Status</span>
                  {report.isHttps ? (
                    <Lock className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Unlock className="h-4 w-4 text-rose-500" />
                  )}
                </div>
                <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {report.isHttps ? 'Encrypted' : 'Insecure HTTP'}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  HTTP {report.statusCode} · {report.latencyMs}ms response
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Server Disclosure</div>
                <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white truncate">
                  {report.serverHeader}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {report.serverHeader === 'Not disclosed' ? 'Good: Version hidden' : 'Warning: Version disclosed'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Cookies Audited</div>
                <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {report.cookieChecks.length}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {report.cookieChecks.filter((c) => c.hasIssues).length} flagged with security risks
                </div>
              </div>
            </div>

            {/* Vulnerability Warnings */}
            {report.detectedVulnerabilities.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-5 dark:border-rose-900/50 dark:bg-rose-950/20">
                <h2 className="text-sm font-semibold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-rose-600" />
                  Detected Security Vulnerabilities &amp; Policy Gaps ({report.detectedVulnerabilities.length})
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-rose-800 dark:text-rose-300">
                  {report.detectedVulnerabilities.map((v, i) => (
                    <li key={i}>{v}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Security Headers Checklist Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">
                HTTP Security Headers Analysis
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Header</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 pr-4 font-medium">Current Value</th>
                      <th className="py-2 font-medium">Actionable Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.headerChecks.map((chk, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-900 dark:text-white">{chk.name}</div>
                          <div className="font-mono text-[11px] text-slate-400">{chk.header}</div>
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          {chk.status === 'Pass' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Pass
                            </span>
                          ) : chk.status === 'Warning' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                              <AlertTriangle className="h-3.5 w-3.5" /> Warning
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                              <XCircle className="h-3.5 w-3.5" /> Missing
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 max-w-xs font-mono text-[11px] text-slate-600 dark:text-slate-400 break-words">
                          {chk.value || <span className="text-slate-400 italic">Not set</span>}
                        </td>
                        <td className="py-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                          <p>{chk.recommendation}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{chk.description}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Cookies Inspection */}
            {report.cookieChecks.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
                  <CookieIcon className="h-4 w-4 text-amber-500" />
                  Cookie Security Flags Inspection ({report.cookieChecks.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Cookie Name</th>
                        <th className="py-2 pr-4 font-medium">Secure Flag</th>
                        <th className="py-2 pr-4 font-medium">HttpOnly Flag</th>
                        <th className="py-2 pr-4 font-medium">SameSite</th>
                        <th className="py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.cookieChecks.map((c, i) => (
                        <tr key={i}>
                          <td className="py-2.5 pr-4 font-mono font-semibold text-slate-900 dark:text-white">
                            {c.name}
                          </td>
                          <td className="py-2.5 pr-4">
                            {c.secure ? (
                              <span className="text-emerald-600 font-semibold">Yes (HTTPS Only)</span>
                            ) : (
                              <span className="text-rose-600 font-semibold">Missing (Insecure)</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4">
                            {c.httpOnly ? (
                              <span className="text-emerald-600 font-semibold">Yes (XSS Protected)</span>
                            ) : (
                              <span className="text-rose-600 font-semibold">Missing (XSS Risk)</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 font-mono">
                            {c.sameSite}
                          </td>
                          <td className="py-2.5">
                            {c.hasIssues ? (
                              <span className="text-rose-600 font-semibold">Needs Hardening</span>
                            ) : (
                              <span className="text-emerald-600 font-semibold">Secure</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}


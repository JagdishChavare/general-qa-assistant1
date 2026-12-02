'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import { generateApiTestSuiteFromCurl, GeneratedApiSuite } from '@/lib/ai-agent';
import {
  FileDiff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Code2,
  Lightbulb,
  Terminal,
  Layers,
  Clock,
  ShieldCheck,
  Send,
} from 'lucide-react';

interface DiffIssue {
  path: string;
  type: 'missing' | 'type_mismatch' | 'unexpected' | 'null_value';
  expected?: string;
  actual?: string;
  message: string;
}

export default function ApiValidatorPage() {
  const { addTestCases } = useQA();

  // Active top-level tab
  const [activeTab, setActiveTab] = useState<'curl' | 'diff'>('curl');

  // --- cURL Generator State ---
  const defaultCurl = `curl -X POST "https://api.example.com/v1/checkout" \\
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \\
  -H "Content-Type: application/json" \\
  -d '{"cart_id": "cart_9918", "amount": 149.50, "currency": "USD", "items_count": 3}'`;

  const [curlInput, setCurlInput] = useState(defaultCurl);
  const [apiSuite, setApiSuite] = useState<GeneratedApiSuite | null>(null);
  const [isGeneratingSuite, setIsGeneratingSuite] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [addedToQueue, setAddedToQueue] = useState(false);
  const [codeTab, setCodeTab] = useState<'scenarios' | 'playwright'>('scenarios');

  const curlPresets = [
    {
      label: 'POST Checkout Order',
      curl: `curl -X POST "https://api.example.com/v1/checkout" \\
  -H "Authorization: Bearer eyJhbGciOiJIUzI1Ni..." \\
  -H "Content-Type: application/json" \\
  -d '{"cart_id": "cart_9918", "amount": 149.50, "currency": "USD", "customer_email": "buyer@company.com"}'`,
    },
    {
      label: 'GET User Profile',
      curl: `curl -X GET "https://api.example.com/v1/users/me" \\
  -H "Authorization: Bearer session_token_abc123" \\
  -H "Accept: application/json"`,
    },
    {
      label: 'PUT Update Inventory',
      curl: `curl -X PUT "https://api.example.com/v1/inventory/items/sku_404" \\
  -H "Authorization: Bearer token_admin_9" \\
  -H "Content-Type: application/json" \\
  -d '{"stock_count": 50, "location_id": "wh_us_east", "is_available": true}'`,
    },
  ];

  const handleGenerateSuite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!curlInput.trim()) return;

    setIsGeneratingSuite(true);
    setAddedToQueue(false);
    setTimeout(() => {
      const suite = generateApiTestSuiteFromCurl(curlInput);
      setApiSuite(suite);
      setIsGeneratingSuite(false);
    }, 350);
  };

  const handleCopyCode = () => {
    if (!apiSuite) return;
    navigator.clipboard.writeText(apiSuite.playwrightCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleAddToTestQueue = () => {
    if (!apiSuite) return;
    addTestCases(apiSuite.testCases, `cURL API Suite: ${apiSuite.method} ${apiSuite.endpoint}`);
    setAddedToQueue(true);
    setTimeout(() => setAddedToQueue(false), 3000);
  };

  // --- JSON Diff State ---
  const defaultExpected = JSON.stringify(
    {
      user_id: 1042,
      username: 'alex_rivera',
      email: 'alex@company.com',
      is_active: true,
      profile: {
        role: 'Lead QA',
        phone: '+1-555-0192',
        permissions: ['read', 'write', 'execute'],
      },
      account_balance: 149.5,
    },
    null,
    2
  );

  const defaultActual = JSON.stringify(
    {
      user_id: '1042', // Type mismatch: string instead of number
      username: 'alex_rivera',
      email: 'alex@company.com',
      is_active: true,
      profile: {
        role: 'Lead QA',
        // phone is missing!
        permissions: ['read', 'write'],
      },
      account_balance: null, // Null value warning
      new_beta_feature_flag: true, // Unexpected extra field
    },
    null,
    2
  );

  const [expectedJson, setExpectedJson] = useState('');
  const [actualJson, setActualJson] = useState('');
  const [diffIssues, setDiffIssues] = useState<DiffIssue[]>([]);
  const [isValidated, setIsValidated] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const handleValidate = () => {
    setParseError(null);
    let expectedObj: any;
    let actualObj: any;

    try {
      expectedObj = JSON.parse(expectedJson);
    } catch (e: any) {
      setParseError(`JSON Error in Expected Baseline: ${e.message}`);
      return;
    }

    try {
      actualObj = JSON.parse(actualJson);
    } catch (e: any) {
      setParseError(`JSON Error in Actual API Response: ${e.message}`);
      return;
    }

    const issues: DiffIssue[] = [];

    const compareObjects = (exp: any, act: any, currentPath: string = '') => {
      for (const key of Object.keys(exp)) {
        const fullPath = currentPath ? `${currentPath}.${key}` : key;

        if (act === null || act === undefined || !(key in act)) {
          issues.push({
            path: fullPath,
            type: 'missing',
            expected: typeof exp[key],
            message: `Key "${fullPath}" is missing in the API response.`,
          });
          continue;
        }

        const expVal = exp[key];
        const actVal = act[key];

        if (actVal === null && expVal !== null) {
          issues.push({
            path: fullPath,
            type: 'null_value',
            expected: typeof expVal,
            actual: 'null',
            message: `Key "${fullPath}" is null (expected populated ${typeof expVal}).`,
          });
          continue;
        }

        const expType = Array.isArray(expVal) ? 'array' : typeof expVal;
        const actType = Array.isArray(actVal) ? 'array' : typeof actVal;

        if (expType !== actType) {
          issues.push({
            path: fullPath,
            type: 'type_mismatch',
            expected: expType,
            actual: actType,
            message: `Type mismatch at "${fullPath}": expected ${expType}, got ${actType}.`,
          });
          continue;
        }

        if (expType === 'object' && expVal !== null && actVal !== null) {
          compareObjects(expVal, actVal, fullPath);
        }
      }

      if (act && typeof act === 'object' && !Array.isArray(act)) {
        for (const key of Object.keys(act)) {
          const fullPath = currentPath ? `${currentPath}.${key}` : key;
          if (!(key in exp)) {
            issues.push({
              path: fullPath,
              type: 'unexpected',
              actual: typeof act[key],
              message: `Unexpected field "${fullPath}" in API response (not in expected schema).`,
            });
          }
        }
      }
    };

    compareObjects(expectedObj, actualObj);
    setDiffIssues(issues);
    setIsValidated(true);
  };

  const handleCopyReport = () => {
    const text = [
      `API Schema Diff Report - ${diffIssues.length} issues found:`,
      ...diffIssues.map((i) => `- [${i.type.toUpperCase()}] ${i.path}: ${i.message}`),
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  return (
    <DashboardLayout pageTitle="API Test Generator & Validator">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                <FileDiff className="w-3 h-3 text-amber-600" />
                API Quality &amp; Contract Suite
              </span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                cURL &amp; Postman Enabled
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              API Test Generator &amp; Validator
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Paste any cURL command or Postman request to generate comprehensive API test scenarios and runnable Playwright tests, or validate schema contracts.
            </p>
          </div>

          {/* Top-Level Tabs */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('curl')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'curl'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Terminal className="w-3.5 h-3.5 text-indigo-600" />
              <span>cURL to API Test Suite</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('diff')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'diff'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileDiff className="w-3.5 h-3.5 text-amber-600" />
              <span>JSON Schema Diff</span>
            </button>
          </div>
        </div>

        {/* TAB 1: cURL to Automated API Test Suite */}
        {activeTab === 'curl' && (
          <div className="space-y-6">
            {/* Input Form */}
            <form
              onSubmit={handleGenerateSuite}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-indigo-600" />
                  <span>Paste cURL Command or API Request</span>
                </label>
                {/* Presets */}
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 flex-wrap">
                  <Lightbulb className="w-3 h-3 text-amber-500" />
                  <span>Try Sample:</span>
                  {curlPresets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setCurlInput(p.curl)}
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-indigo-600 font-medium"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={5}
                required
                value={curlInput}
                onChange={(e) => setCurlInput(e.target.value)}
                placeholder={'curl -X POST https://api.example.com/checkout -H "Content-Type: application/json" -d \'{"amount": 99.99}\''}
                className="w-full text-xs font-mono p-3 bg-slate-900 text-slate-100 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 leading-relaxed border border-slate-800"
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-400">
                  ⚡ Auto-derives Happy Path (200), Bad Request (400), Auth (401), Boundary (422), and Latency SLA
                </span>
                <button
                  type="submit"
                  disabled={isGeneratingSuite || !curlInput.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isGeneratingSuite ? 'Parsing & Synthesizing...' : '⚡ Generate API Test Suite'}</span>
                </button>
              </div>
            </form>

            {/* Empty State */}
            {!apiSuite && !isGeneratingSuite && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center">
                <Terminal className="mx-auto h-10 w-10 text-slate-400" />
                <h2 className="mt-3 text-base font-semibold text-slate-800">
                  Generate complete API test suites from any cURL command
                </h2>
                <p className="mx-auto mt-1 max-w-xl text-sm text-slate-500">
                  Paste a request from Postman, Chrome DevTools Network Tab, or curl documentation. The AI agent generates functional, validation, security, and performance test cases with runnable Playwright code.
                </p>
              </div>
            )}

            {/* Generated Suite Output */}
            {apiSuite && (
              <div className="space-y-6">
                {/* Endpoint Summary Card */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-extrabold px-3 py-1.5 rounded-lg bg-indigo-600 text-white">
                      {apiSuite.method}
                    </span>
                    <div>
                      <h3 className="font-mono text-sm font-bold text-slate-900 truncate max-w-lg">
                        {apiSuite.endpoint}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                        <span>Headers: <strong>{Object.keys(apiSuite.headers).length}</strong></span>
                        <span>•</span>
                        <span>Auth: <strong>{apiSuite.hasAuth ? 'Protected' : 'Public'}</strong></span>
                        <span>•</span>
                        <span>Generated Scenarios: <strong className="text-indigo-600">{apiSuite.scenarios.length}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddToTestQueue}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-2xs"
                    >
                      {addedToQueue ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added to QA Queue!</span>
                        </>
                      ) : (
                        <>
                          <Layers className="w-3.5 h-3.5" />
                          <span>Export to QA Test Queue ({apiSuite.testCases.length})</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Sub-Tabs: Scenarios Table vs Playwright Code */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
                    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => setCodeTab('scenarios')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                          codeTab === 'scenarios' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Test Scenarios Matrix ({apiSuite.scenarios.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCodeTab('playwright')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition ${
                          codeTab === 'playwright' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        Runnable Playwright TypeScript Code
                      </button>
                    </div>

                    {codeTab === 'playwright' && (
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 transition"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCode ? 'Copied to Clipboard!' : 'Copy Automation Script'}</span>
                      </button>
                    )}
                  </div>

                  {/* Scenarios Table */}
                  {codeTab === 'scenarios' && (
                    <div className="divide-y divide-slate-100">
                      {apiSuite.scenarios.map((sc) => {
                        const typeColor =
                          sc.type === 'Happy Path'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : sc.type.includes('Security')
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : sc.type.includes('SLA')
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200';

                        return (
                          <div key={sc.id} className="py-3.5 flex flex-col md:flex-row md:items-start justify-between gap-3 text-xs">
                            <div className="space-y-1 max-w-xl">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                                  {sc.id}
                                </span>
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${typeColor}`}>
                                  {sc.type}
                                </span>
                                <span className="font-mono font-bold text-indigo-600">
                                  Expect HTTP {sc.expectedStatus}
                                </span>
                              </div>
                              <p className="font-semibold text-slate-900 text-sm">{sc.name}</p>
                              <p className="text-slate-500 leading-relaxed">{sc.description}</p>
                              {sc.payload && (
                                <details className="mt-1">
                                  <summary className="text-[11px] text-indigo-600 cursor-pointer font-medium">
                                    View Test Payload
                                  </summary>
                                  <pre className="mt-1.5 p-2 bg-slate-50 rounded-lg border border-slate-200 font-mono text-[11px] text-slate-700 overflow-x-auto">
                                    {JSON.stringify(sc.payload, null, 2)}
                                  </pre>
                                </details>
                              )}
                            </div>

                            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 md:max-w-xs w-full shrink-0">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                                Assertion Check
                              </span>
                              <code className="font-mono text-[11px] text-slate-800 block break-words">
                                {sc.assertion}
                              </code>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Playwright Code */}
                  {codeTab === 'playwright' && (
                    <div className="space-y-2">
                      <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed border border-slate-800">
                        {apiSuite.playwrightCode}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: JSON Schema & Contract Diff Validator (Preserved & Polished) */}
        {activeTab === 'diff' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2">
                  <FileDiff className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold text-slate-900">
                    JSON Schema &amp; Contract Diff Inputs
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Lightbulb className="w-3 h-3 text-amber-500" />
                  <span>Preset:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setExpectedJson(defaultExpected);
                      setActualJson(defaultActual);
                    }}
                    className="text-amber-700 hover:text-amber-900 hover:underline px-1 py-0.5 bg-amber-50 rounded text-[11px] font-medium"
                  >
                    Load Broken Schema Mismatch
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Expected Schema / API Contract *
                  </label>
                  <textarea
                    rows={12}
                    value={expectedJson}
                    onChange={(e) => setExpectedJson(e.target.value)}
                    placeholder="Paste baseline JSON schema..."
                    className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Actual API Response Received *
                  </label>
                  <textarea
                    rows={12}
                    value={actualJson}
                    onChange={(e) => setActualJson(e.target.value)}
                    placeholder="Paste actual API response JSON..."
                    className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 leading-relaxed"
                  />
                </div>
              </div>

              {parseError && (
                <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              <div className="pt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setExpectedJson('');
                    setActualJson('');
                    setDiffIssues([]);
                    setIsValidated(false);
                    setParseError(null);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Clear Fields
                </button>

                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={!expectedJson.trim() || !actualJson.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Compare Contract &amp; Schema Diff</span>
                </button>
              </div>
            </div>

            {/* Diff Results */}
            {isValidated && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      Diff Findings ({diffIssues.length})
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        diffIssues.length === 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {diffIssues.length === 0 ? 'Exact Contract Match' : 'Contract Violations'}
                    </span>
                  </div>

                  {diffIssues.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyReport}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-200"
                    >
                      {copiedReport ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedReport ? 'Copied!' : 'Copy Diff Report'}</span>
                    </button>
                  )}
                </div>

                {diffIssues.length === 0 ? (
                  <div className="p-8 text-center text-emerald-700 bg-emerald-50/50 rounded-xl border border-emerald-200 text-sm font-semibold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>All keys, types, and values perfectly conform to the expected API contract!</span>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {diffIssues.map((issue, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              issue.type === 'missing'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : issue.type === 'type_mismatch'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {issue.type.replace('_', ' ')}
                          </span>
                          <span className="font-mono font-bold text-slate-900">{issue.path}</span>
                        </div>
                        <p className="text-slate-600">{issue.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

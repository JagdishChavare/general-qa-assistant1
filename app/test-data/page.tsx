'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import {
  Database,
  Copy,
  Check,
  RefreshCw,
  ShieldAlert,
  CreditCard,
  Calendar,
  Hash,
  UserCheck,
  FileCode,
  Download,
} from 'lucide-react';

type DataCategory = 'users' | 'boundary' | 'security' | 'financial' | 'datetime';

interface TestDataItem {
  id: string;
  category: DataCategory;
  label: string;
  type: 'Valid' | 'Invalid' | 'Edge Case' | 'Security';
  value: string;
  description: string;
}

export default function TestDataGeneratorPage() {
  const [activeCategory, setActiveCategory] = useState<DataCategory>('users');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyAllState, setCopyAllState] = useState(false);
  const [customLength, setCustomLength] = useState<number>(255);

  const testDatasets: Record<DataCategory, TestDataItem[]> = {
    users: [
      {
        id: 'usr-1',
        category: 'users',
        label: 'Valid Standard Email',
        type: 'Valid',
        value: 'alex.rivera+qa.testing@enterprise-domain.co.uk',
        description: 'RFC 5322 compliant with plus-tagging and multi-part TLD.',
      },
      {
        id: 'usr-2',
        category: 'users',
        label: 'Missing @ Symbol',
        type: 'Invalid',
        value: 'alex.rivera.enterprise-domain.com',
        description: 'Should trigger client and server inline regex validation.',
      },
      {
        id: 'usr-3',
        category: 'users',
        label: 'Multiple @ Characters',
        type: 'Invalid',
        value: 'alex@@enterprise@domain.com',
        description: 'Tests parser split bounds.',
      },
      {
        id: 'usr-4',
        category: 'users',
        label: 'Unicode / International Name',
        type: 'Edge Case',
        value: "Renée Marie O'Connor-Smith ☕ 🚀",
        description: 'Tests UTF-8 multibyte character encoding, hyphens, and single quotes.',
      },
      {
        id: 'usr-5',
        category: 'users',
        label: 'Max Length String (255 chars)',
        type: 'Edge Case',
        value: 'A'.repeat(255),
        description: 'Standard VARCHAR(255) boundary limit check.',
      },
      {
        id: 'usr-6',
        category: 'users',
        label: 'Overflow String (256 chars)',
        type: 'Invalid',
        value: 'A'.repeat(256),
        description: 'Exceeds VARCHAR(255) by 1 character; checks db truncation error.',
      },
      {
        id: 'usr-7',
        category: 'users',
        label: 'Leading/Trailing Whitespace Name',
        type: 'Edge Case',
        value: '   Alex Rivera   ',
        description: 'Tests string trimming sanitation in form submission.',
      },
    ],
    boundary: [
      {
        id: 'bnd-1',
        category: 'boundary',
        label: 'Zero Value',
        type: 'Edge Case',
        value: '0',
        description: 'Checks zero-division and falsey boolean evaluations.',
      },
      {
        id: 'bnd-2',
        category: 'boundary',
        label: 'Negative Integer (-1)',
        type: 'Invalid',
        value: '-1',
        description: 'Tests non-negative quantity / inventory guards.',
      },
      {
        id: 'bnd-3',
        category: 'boundary',
        label: '32-Bit Max Signed Integer',
        type: 'Edge Case',
        value: '2147483647',
        description: 'MAX_INT32 boundary limit (2^31 - 1).',
      },
      {
        id: 'bnd-4',
        category: 'boundary',
        label: '32-Bit Integer Overflow',
        type: 'Invalid',
        value: '2147483648',
        description: 'MAX_INT32 + 1; triggers numeric overflow in standard DB integers.',
      },
      {
        id: 'bnd-5',
        category: 'boundary',
        label: '64-Bit BigInt Max',
        type: 'Edge Case',
        value: '9223372036854775807',
        description: 'MAX_INT64 boundary for IDs and microsecond timestamps.',
      },
      {
        id: 'bnd-6',
        category: 'boundary',
        label: 'Extreme Float Precision',
        type: 'Edge Case',
        value: '0.0000000000000001',
        description: 'Checks IEEE-754 floating point precision loss in currency / math.',
      },
      {
        id: 'bnd-7',
        category: 'boundary',
        label: 'Empty String & Null Byte',
        type: 'Invalid',
        value: '""',
        description: 'Empty string token to test null vs blank handling.',
      },
    ],
    security: [
      {
        id: 'sec-1',
        category: 'security',
        label: 'Standard XSS Vector (<script>)',
        type: 'Security',
        value: '<script>alert(document.cookie)</script>',
        description: 'Basic reflective cross-site scripting payload.',
      },
      {
        id: 'sec-2',
        category: 'security',
        label: 'HTML5 Image Error XSS',
        type: 'Security',
        value: '<img src=x onerror="alert(\'XSS\')" />',
        description: 'Self-executing tag bypasses script tag filters.',
      },
      {
        id: 'sec-3',
        category: 'security',
        label: 'SVG Vector with Event Handler',
        type: 'Security',
        value: '<svg onload="alert(1)">',
        description: 'SVG XML vector for rich text and avatar uploads.',
      },
      {
        id: 'sec-4',
        category: 'security',
        label: 'SQL Injection: Tautology Auth Bypass',
        type: 'Security',
        value: "' OR '1'='1' --",
        description: 'Classic SQL injection payload for login username / email fields.',
      },
      {
        id: 'sec-5',
        category: 'security',
        label: 'SQL Injection: UNION SELECT',
        type: 'Security',
        value: "admin' UNION SELECT 1, @@version, 3 --",
        description: 'Attempts schema reconnaissance and error disclosure.',
      },
      {
        id: 'sec-6',
        category: 'security',
        label: 'Directory Traversal (/etc/passwd)',
        type: 'Security',
        value: '../../../../../../../../etc/passwd',
        description: 'Tests file path and document download parameter sanitation.',
      },
      {
        id: 'sec-7',
        category: 'security',
        label: 'Null Byte Injection',
        type: 'Security',
        value: 'document.pdf\x00.exe',
        description: 'Checks filename extension sanitation and poison null byte handling.',
      },
    ],
    financial: [
      {
        id: 'fin-1',
        category: 'financial',
        label: 'Stripe Test Card (Visa - Always Passes)',
        type: 'Valid',
        value: '4242 4242 4242 4242',
        description: 'Expiry: 12/28 | CVC: 123 | Simulates approved transaction.',
      },
      {
        id: 'fin-2',
        category: 'financial',
        label: 'Stripe Test Card (Declined: Insufficient Funds)',
        type: 'Invalid',
        value: '4000 0000 0000 0995',
        description: 'Simulates card declined with code insufficient_funds.',
      },
      {
        id: 'fin-3',
        category: 'financial',
        label: 'Stripe Test Card (Requires 3D Secure)',
        type: 'Edge Case',
        value: '4000 0000 0000 3063',
        description: 'Triggers 3DS 2.0 challenge modal redirect.',
      },
      {
        id: 'fin-4',
        category: 'financial',
        label: 'MasterCard Test Number',
        type: 'Valid',
        value: '5555 5555 5555 4444',
        description: 'Standard test card for MasterCard routing.',
      },
      {
        id: 'fin-5',
        category: 'financial',
        label: 'Negative Price Amount',
        type: 'Invalid',
        value: '-49.99',
        description: 'Attempts price manipulation / refund exploitation.',
      },
      {
        id: 'fin-6',
        category: 'financial',
        label: 'Fractional Cent Amount',
        type: 'Edge Case',
        value: '19.9999',
        description: 'Checks decimal rounding / truncation in cart calculation.',
      },
    ],
    datetime: [
      {
        id: 'dt-1',
        category: 'datetime',
        label: 'Leap Year Date',
        type: 'Edge Case',
        value: '2024-02-29T23:59:59Z',
        description: 'Valid leap day timestamp; checks date calculation bugs.',
      },
      {
        id: 'dt-2',
        category: 'datetime',
        label: 'Invalid Leap Year Date',
        type: 'Invalid',
        value: '2025-02-29',
        description: 'February 29 in a non-leap year (must fail date validation).',
      },
      {
        id: 'dt-3',
        category: 'datetime',
        label: 'Unix Epoch Start',
        type: 'Edge Case',
        value: '1970-01-01T00:00:00.000Z',
        description: 'Timestamp 0; tests default / fallback date calculations.',
      },
      {
        id: 'dt-4',
        category: 'datetime',
        label: 'Year 2038 Bug (32-Bit Overflow)',
        type: 'Edge Case',
        value: '2038-01-19T03:14:08Z',
        description: 'Max 32-bit signed Unix timestamp (2147483647).',
      },
      {
        id: 'dt-5',
        category: 'datetime',
        label: 'ISO 8601 with Offset & Milliseconds',
        type: 'Valid',
        value: '2026-11-11T18:30:00.123+05:30',
        description: 'Tests timezone offset parser and millisecond precision.',
      },
    ],
  };

  const currentList = testDatasets[activeCategory];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCopyAll = () => {
    const allText = currentList.map((item) => `${item.label}: ${item.value}`).join('\n');
    navigator.clipboard.writeText(allText);
    setCopyAllState(true);
    setTimeout(() => setCopyAllState(false), 2000);
  };

  const handleGenerateCustomString = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    let res = '';
    for (let i = 0; i < customLength; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    navigator.clipboard.writeText(res);
    alert(`Generated and copied random string of ${customLength} characters!`);
  };

  return (
    <DashboardLayout pageTitle="Smart Test Data Generator">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Database className="w-3 h-3 text-emerald-600" />
              QA Test Data Toolkit
            </span>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
              5 Categories • 32 Payloads
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Smart Test Data Generator
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Instant edge-case inputs, boundary values, security payloads, and payment cards for manual and automated QA verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition-colors"
          >
            {copyAllState ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied All!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Current Category</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        <button
          type="button"
          onClick={() => setActiveCategory('users')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeCategory === 'users'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>User & Form Inputs</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('boundary')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeCategory === 'boundary'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Hash className="w-4 h-4" />
          <span>Boundary & Numeric</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('security')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeCategory === 'security'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Security & Injections</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('financial')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeCategory === 'financial'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Payments & Cards</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveCategory('datetime')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            activeCategory === 'datetime'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Date & Time</span>
        </button>
      </div>

      {/* Main Grid: Data Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {currentList.map((item) => {
          const typeBadgeColor =
            item.type === 'Valid'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : item.type === 'Invalid'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : item.type === 'Security'
              ? 'bg-purple-50 text-purple-700 border-purple-200'
              : 'bg-amber-50 text-amber-700 border-amber-200';

          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${typeBadgeColor}`}
                  >
                    {item.type}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.value)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Copy payload"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <h3 className="text-xs font-bold text-slate-800 leading-snug">
                  {item.label}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Payload Box */}
              <div className="mt-4 pt-3 border-t border-slate-100">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 font-mono text-xs text-slate-800 break-all select-all flex items-center justify-between gap-2 group">
                  <span className="truncate max-h-16 overflow-y-auto">{item.value}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.value)}
                    className="shrink-0 text-slate-400 group-hover:text-blue-600 p-1"
                  >
                    {copiedId === item.id ? (
                      <span className="text-[10px] font-bold text-emerald-600">Copied</span>
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Custom String Length Generator */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Custom Boundary String Generator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Quickly generate random strings of exact lengths (e.g., 255, 512, 1024, 4096) to test buffer limits and database column truncations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Length:</label>
              <input
                type="number"
                min="1"
                max="10000"
                value={customLength}
                onChange={(e) => setCustomLength(Number(e.target.value))}
                className="w-20 text-xs p-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 font-mono font-bold text-slate-800"
              />
            </div>
            <button
              type="button"
              onClick={handleGenerateCustomString}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors shrink-0"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Copy String</span>
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}


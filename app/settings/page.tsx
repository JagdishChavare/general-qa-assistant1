'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { useQA } from '@/lib/qa-store';
import {
  Settings,
  Shield,
  Key,
  Cpu,
  Save,
  CheckCircle2,
  Trash2,
} from 'lucide-react';

export default function SettingsPage() {
  const { clearAllData, testCases, bugs, projects } = useQA();

  const [saved, setSaved] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('Google Gemini (Gemini 1.5 Pro)');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleClear = () => {
    if (confirm('Are you sure you want to clear all your created test cases, bugs, and projects?')) {
      clearAllData();
      setCleared(true);
      setTimeout(() => setCleared(false), 2500);
    }
  };

  return (
    <DashboardLayout pageTitle="Settings & Configuration">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 gap-4 border-b border-slate-200 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              <Settings className="w-3 h-3 text-slate-600" />
              Workspace & AI Agent Preferences
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Settings & AI Configuration
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure your AI agent engine, workspace preferences, and local test data storage.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {saved && (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* AI Engine Configuration */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  AI Model Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Choose the AI model powering test case generation and bug report synthesis
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              Agent Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                AI Provider
              </label>
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 font-medium text-slate-800"
              >
                <option>Google Gemini (Gemini 1.5 Pro)</option>
                <option>Anthropic Claude (Claude 3.5 Sonnet)</option>
                <option>OpenAI (GPT-4o)</option>
                <option>Local Agent (Built-in Rule Engine)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                API Key (Optional)
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="Optional custom API key"
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-mono focus:bg-white focus:outline-hidden focus:border-blue-500"
                />
                <Key className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                The built-in intelligent agent generates test cases and bug reports out of the box.
              </p>
            </div>
          </div>
        </div>

        {/* Data Management Section */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Workspace Test Data
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Stored locally in browser
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Current Storage: {projects.length} Projects, {testCases.length} Test Cases, {bugs.length} Bug Reports
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Clear all your created test cases, bug reports, and projects to start fresh.
              </p>
            </div>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200 transition-colors shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{cleared ? 'Cleared!' : 'Reset All Test Data'}</span>
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

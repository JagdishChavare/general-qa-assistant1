'use client';

import React, { useState } from 'react';
import { useQA } from '@/lib/qa-store';
import { X, FolderPlus, Sparkles } from 'lucide-react';

export const CreateProjectModal: React.FC = () => {
  const { isCreateProjectOpen, setIsCreateProjectOpen, addProject } = useQA();
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [environment, setEnvironment] = useState('Staging');

  if (!isCreateProjectOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addProject(name.trim(), key.trim(), environment);
    setName('');
    setKey('');
    setEnvironment('Staging');
    setIsCreateProjectOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <FolderPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Create New QA Project
              </h3>
              <p className="text-[11px] text-slate-500">
                Isolates tests, bugs, and dashboard metrics
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateProjectOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Payments Microservice"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                // Auto-suggest key from name if key is empty
                if (!key) {
                  const words = e.target.value.trim().split(/\s+/);
                  const suggested = words.map((w) => w[0]).join('').slice(0, 4).toUpperCase();
                  if (suggested) setKey(suggested);
                }
              }}
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Project Key (ID Prefix)
            </label>
            <input
              type="text"
              placeholder="e.g. PAY"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono uppercase"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Used for test case identifiers (e.g. {key || 'QA'}-TC-001)
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Target Environment
            </label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            >
              <option value="Staging">Staging</option>
              <option value="Development">Development</option>
              <option value="Production">Production</option>
              <option value="QA-Live">QA-Live</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCreateProjectOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Create &amp; Switch Workspace</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};


'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Project } from '@/lib/demo-data';
import { Play, ArrowUpRight, FolderGit2, CheckCircle2, Loader2 } from 'lucide-react';

interface ProjectsTableProps {
  projects: Project[];
}

export const ProjectsTable: React.FC<ProjectsTableProps> = ({ projects: initialProjects }) => {
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [runningId, setRunningId] = useState<string | null>(null);

  const handleExecute = (id: string) => {
    setRunningId(id);
    setTimeout(() => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id === id) {
            return {
              ...p,
              lastRun: 'Just now',
              status: 'Healthy',
              passedTests: p.totalTests,
              failedTests: 0,
              passRate: 100,
            };
          }
          return p;
        })
      );
      setRunningId(null);
    }, 1200);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Table Header / Toolbar */}
      <div className="p-5 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Recent Projects & Test Suites
            </h2>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
              {projects.length} Active Suites
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time health status, pass rate breakdown, and execution recency
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/test-cases"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            <span>View All Suites</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Table responsive container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/80 text-slate-500 font-semibold border-b border-slate-200/70 uppercase tracking-wider text-[11px]">
            <tr>
              <th scope="col" className="py-3 px-4 sm:px-6">Project Name</th>
              <th scope="col" className="py-3 px-4">Environment</th>
              <th scope="col" className="py-3 px-4">Tests (Pass / Total)</th>
              <th scope="col" className="py-3 px-4">Pass Rate</th>
              <th scope="col" className="py-3 px-4">Health Status</th>
              <th scope="col" className="py-3 px-4">Last Execution</th>
              <th scope="col" className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {projects.map((project) => {
              const isRunning = runningId === project.id;
              const statusColor =
                project.status === 'Healthy'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : project.status === 'Needs Review'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200';

              const envColor =
                project.environment === 'Production'
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : project.environment === 'Staging'
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200';

              return (
                <tr
                  key={project.id}
                  className="hover:bg-slate-50/60 transition-colors group"
                >
                  {/* Project Name + Key */}
                  <td className="py-3.5 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-600 group-hover:border-blue-200 transition-colors shrink-0">
                        <FolderGit2 className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors block text-xs sm:text-sm">
                          {project.name}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {project.key}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Environment */}
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md font-semibold text-[11px] border ${envColor}`}
                    >
                      {project.environment}
                    </span>
                  </td>

                  {/* Total Tests */}
                  <td className="py-3.5 px-4">
                    <span className="text-slate-800 font-semibold">
                      {project.passedTests}
                    </span>
                    <span className="text-slate-400"> / {project.totalTests}</span>
                    <span className="block text-[11px] text-slate-500">
                      {project.failedTests > 0 ? (
                        <span className="text-rose-600 font-medium">
                          {project.failedTests} failed
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-medium">
                          0 failures
                        </span>
                      )}
                    </span>
                  </td>

                  {/* Pass Rate Progress Bar */}
                  <td className="py-3.5 px-4 min-w-[140px]">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-800">
                        {project.passRate}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          project.passRate >= 95
                            ? 'bg-emerald-500'
                            : project.passRate >= 85
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${project.passRate}%` }}
                      />
                    </div>
                  </td>

                  {/* Status Pill */}
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusColor}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          project.status === 'Healthy'
                            ? 'bg-emerald-500'
                            : project.status === 'Needs Review'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                      />
                      {project.status}
                    </span>
                  </td>

                  {/* Last Run */}
                  <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                    {project.lastRun}
                  </td>

                  {/* Action */}
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleExecute(project.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 rounded-lg transition-colors border border-blue-200/60 disabled:opacity-50"
                      title="Run regression tests for this project"
                    >
                      {isRunning ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                          <span>Running...</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-current" />
                          <span>Execute</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

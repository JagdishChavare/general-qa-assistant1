import React from 'react';
import Link from 'next/link';
import {
  FileSearch,
  Sparkles,
  Bug,
  RotateCcw,
  Network,
  ArrowRight,
} from 'lucide-react';

export const QuickActions: React.FC = () => {
  const tools = [
    {
      title: 'Analyze Requirements',
      desc: 'Parse user stories & extract acceptance criteria',
      href: '/requirements',
      icon: FileSearch,
      iconColor: 'text-indigo-600',
      bgColor: 'bg-indigo-50/70',
      buttonText: 'Launch Analyzer',
    },
    {
      title: 'Generate Test Cases',
      desc: 'Create functional, edge-case & regression suites',
      href: '/test-cases',
      icon: Sparkles,
      iconColor: 'text-blue-600',
      bgColor: 'bg-blue-50/70',
      buttonText: 'New Suite',
    },
    {
      title: 'Log Defect Report',
      desc: 'Standardized bug reports with steps to reproduce',
      href: '/bugs',
      icon: Bug,
      iconColor: 'text-rose-600',
      bgColor: 'bg-rose-50/70',
      buttonText: 'Report Bug',
    },
    {
      title: 'API Health Testing',
      desc: 'Validate REST endpoints, response codes & payloads',
      href: '/api-testing',
      icon: Network,
      iconColor: 'text-emerald-600',
      bgColor: 'bg-emerald-50/70',
      buttonText: 'Run Probe',
    },
    {
      title: 'Regression Testing',
      desc: 'Execute automated regression checks across releases',
      href: '/regression',
      icon: RotateCcw,
      iconColor: 'text-amber-600',
      bgColor: 'bg-amber-50/70',
      buttonText: 'View Suites',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Quick Access QA Tools
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Launch specialized QA assistant modules directly
          </p>
        </div>
        <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg w-fit border border-blue-100">
          5 Core Workflows
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 mt-4">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.title}
              href={tool.href}
              className="flex flex-col justify-between p-4 rounded-xl border border-slate-200/90 bg-slate-50/40 hover:bg-white hover:border-blue-300 hover:shadow-md transition-all duration-200 group"
            >
              <div>
                <div
                  className={`w-9 h-9 rounded-lg ${tool.bgColor} ${tool.iconColor} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-slate-800 text-xs sm:text-sm group-hover:text-blue-600 transition-colors">
                  {tool.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {tool.desc}
                </p>
              </div>

              <div className="mt-4 pt-2 flex items-center justify-between text-xs font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                <span>{tool.buttonText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

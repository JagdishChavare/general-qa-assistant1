'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  FileCode,
  FileCheck2,
  X,
  Loader2,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export interface ParsedDocumentResult {
  fileName: string;
  fileSize: number;
  fileType: string;
  text: string;
  metadata?: {
    sheetsCount?: number;
    paragraphsCount?: number;
    wordCount?: number;
  };
}

interface DocumentUploadZoneProps {
  onDocumentLoaded: (text: string, meta: ParsedDocumentResult) => void;
  onAutoGenerate?: () => void;
  acceptedFormatsText?: string;
  label?: string;
  compact?: boolean;
}

export function DocumentUploadZone({
  onDocumentLoaded,
  onAutoGenerate,
  acceptedFormatsText = '.md, .txt, .docx (Word), .xlsx / .xls / .csv (Excel)',
  label = 'Upload Specification Document',
  compact = false,
}: DocumentUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<ParsedDocumentResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
      return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
    }
    if (ext === 'docx' || ext === 'doc') {
      return <FileText className="w-5 h-5 text-blue-600" />;
    }
    if (ext === 'md' || ext === 'markdown') {
      return <FileCode className="w-5 h-5 text-purple-600" />;
    }
    return <FileText className="w-5 h-5 text-slate-600" />;
  };

  const handleProcessFile = async (file: File) => {
    setErrorMsg(null);
    setIsParsing(true);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase();

      // Client-side instant reader for text/markdown
      if (ext === 'md' || ext === 'markdown' || ext === 'txt' || ext === 'json') {
        const text = await file.text();
        const wordCount = text.split(/\s+/).filter(Boolean).length;
        const result: ParsedDocumentResult = {
          fileName: file.name,
          fileSize: file.size,
          fileType: ext,
          text: text.trim(),
          metadata: { wordCount },
        };
        setUploadedFile(result);
        onDocumentLoaded(result.text, result);
        setIsParsing(false);
        return;
      }

      // For Word (.docx) and Excel (.xlsx, .xls, .csv), send to robust API route
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/parse-document', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Failed to extract text from ${file.name}`);
      }

      const result: ParsedDocumentResult = {
        fileName: file.name,
        fileSize: file.size,
        fileType: ext || 'doc',
        text: data.text || '',
        metadata: data.metadata || {},
      };

      setUploadedFile(result);
      onDocumentLoaded(result.text, result);
    } catch (err: any) {
      console.error('File parsing error:', err);
      setErrorMsg(err.message || 'Failed to read document.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      await handleProcessFile(file);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      await handleProcessFile(file);
    }
  };

  const handleClear = () => {
    setUploadedFile(null);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.txt,.docx,.xlsx,.xls,.csv"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* When a file is loaded */}
      {uploadedFile ? (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/60 rounded-xl mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white dark:bg-slate-900 shadow-2xs border border-indigo-100 dark:border-indigo-800">
              {getFileIcon(uploadedFile.fileName)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-xs">
                  {uploadedFile.fileName}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                  <FileCheck2 className="w-3 h-3" /> Extracted
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {formatFileSize(uploadedFile.fileSize)} ·{' '}
                {uploadedFile.metadata?.wordCount
                  ? `${uploadedFile.metadata.wordCount.toLocaleString()} words`
                  : `${uploadedFile.text.length} chars`}
                {uploadedFile.metadata?.sheetsCount
                  ? ` · ${uploadedFile.metadata.sheetsCount} sheets`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {onAutoGenerate && (
              <button
                type="button"
                onClick={onAutoGenerate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-2xs transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Analyze &amp; Generate Now
              </button>
            )}
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-lg transition"
              title="Remove file"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Dropzone / Upload Trigger */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative cursor-pointer transition-all duration-200 border-2 border-dashed rounded-xl ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 ring-4 ring-indigo-500/10'
              : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:border-indigo-600 dark:hover:bg-slate-900/40'
          } ${compact ? 'p-3 text-center' : 'p-4 sm:p-5 text-center'}`}
        >
          {isParsing ? (
            <div className="flex flex-col items-center justify-center py-2 gap-2 text-indigo-600 dark:text-indigo-400">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs font-medium">Extracting text &amp; formatting from document...</span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-left">
                <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 shrink-0">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {label}
                    </span>
                    <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-100/60 dark:bg-indigo-950/80 px-2 py-0.5 rounded-md">
                      Browse or Drop
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Supports {acceptedFormatsText}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-lg shadow-2xs">
                <span>Select file</span>
              </div>
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="mt-2 flex items-center gap-2 p-2.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg dark:bg-rose-950/30 dark:border-rose-900/50 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}

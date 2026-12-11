'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookOpen, Key, Sparkles, Plus, GraduationCap } from 'lucide-react';

export function Navbar() {
  const [apiKey, setApiKey] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasEnvKey, setHasEnvKey] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('GEMINI_CUSTOM_KEY') || '';
    setApiKey(saved);
  }, []);

  const handleSaveKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('GEMINI_CUSTOM_KEY', key);
    setIsModalOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 shadow-sm">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-blue-900 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="tracking-tight flex items-center gap-1.5">
                QBank <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Generator</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsModalOpen(true)}
              className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                apiKey
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
              }`}
              title="Configure Gemini API Key"
            >
              <Key className="w-3.5 h-3.5" />
              <span>{apiKey ? 'API Key Set' : 'Set Gemini Key'}</span>
            </button>

            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:text-blue-600 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>

            <Link
              href="/courses/new"
              className="flex items-center gap-1.5 text-xs sm:text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 px-3.5 py-1.5 rounded-lg shadow-sm shadow-blue-500/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Course</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Modal for setting Gemini API Key */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-100 text-blue-700 rounded-lg">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-slate-900">Gemini API Key</h3>
                <p className="text-xs text-slate-500">For AI syllabus parsing & question generation</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 mb-4">
              Enter your Gemini API Key below, or set <code className="bg-slate-100 px-1 py-0.5 rounded text-xs font-mono">GEMINI_API_KEY</code> in <code className="bg-slate-100 px-1 py-0.5 rounded text-xs font-mono">.env</code>.
              If left blank, our intelligent built-in curriculum heuristics will automatically power demo parsing & questions!
            </p>

            <input
              type="password"
              placeholder="AIzaSy..."
              defaultValue={apiKey}
              id="gemini-key-input"
              className="w-full px-3.5 py-2.5 border rounded-lg text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById('gemini-key-input') as HTMLInputElement;
                  handleSaveKey(input?.value || '');
                }}
                className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


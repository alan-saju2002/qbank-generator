'use client';

import React, { useState } from 'react';
import {
  Upload,
  FileText,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileUp,
  BookOpen,
  Layers,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';
import { ModuleDefinition, getPartLetter } from '@/types';

interface Step2Props {
  courseId: string;
  courseName: string;
  onParsed: (modules: ModuleDefinition[]) => void;
  onBack?: () => void;
}

const SAMPLE_ALGORITHMS_SYLLABUS = `
MODULE 1: Introduction to Algorithms & Asymptotic Analysis
Notion of algorithm, fundamentals of algorithmic problem solving, analysis framework, worst-case, best-case, average-case running time. Asymptotic notations: Big Oh, Omega, Theta, Little oh, Little omega notations and basic efficiency classes. Mathematical analysis of non-recursive and recursive algorithms. Recurrence relations, substitution method, recursion tree, Master theorem. Amortized analysis: aggregate method, accounting method, potential method.

MODULE 2: Divide-and-Conquer & Greedy Techniques
Divide and conquer paradigm, Merge sort, Quick sort, selection problem, Strassen matrix multiplication, Closest Pair of points. Greedy strategy: elements of greedy choice property, optimal substructure. Fractional knapsack problem, Huffman codes, Job sequencing with deadlines, Minimum spanning tree: Prim and Kruskal algorithms with disjoint sets.

MODULE 3: Dynamic Programming
Dynamic programming principles: memoization vs tabulation, optimal substructure, overlapping subproblems. 0/1 Knapsack problem, Matrix chain multiplication, Longest common subsequence (LCS), Optimal binary search trees. Shortest paths: Bellman-Ford algorithm with negative cycles, Floyd-Warshall all-pairs shortest paths, transitive closure.

MODULE 4: Graph Algorithms & Backtracking
Graph search: Depth First Search (DFS), Breadth First Search (BFS), topological sort, strongly connected components (Kosaraju). Backtracking strategy: state space tree, bounding functions, N-Queens problem, Sum of Subsets, Graph coloring, Hamiltonian circuits. Branch and Bound: FIFO and LC branch-and-bound, 15-puzzle, Traveling Salesperson Problem (TSP) with reduced cost matrices.

MODULE 5: Complexity Classes & Approximation Algorithms
Tractable and intractable problems, deterministic vs non-deterministic algorithms. Complexity classes: P, NP, NP-Complete, and NP-Hard. Reducibility, Cook-Levin theorem, proving NP-Completeness (3-SAT to Vertex Cover). Approximation algorithms: approximation ratio, performance guarantees. 2-approximation for Vertex Cover, TSP with triangle inequality, Set Cover greedy approximation.
`;

const SAMPLE_STUDY_NOTES = `
KEY STUDY NOTES & LECTURE SUMMARY FOR ALGORITHMS:
1. Asymptotic Analysis: Big Oh represents upper bound O(g(n)), Big Omega represents lower bound Ω(g(n)), Theta represents tight bound Θ(g(n)). Master Theorem solves T(n) = aT(n/b) + f(n) across 3 cases depending on n^(log_b a) vs f(n).
2. Divide-and-Conquer: Merge sort operates in O(n log n) stable time; Quick sort has O(n log n) expected and O(n^2) worst-case time with Lomuto/Hoare partitioning. Strassen matrix multiplication uses 7 multiplications achieving O(n^2.81).
3. Greedy & DP: Greedy requires optimal substructure and greedy choice property (e.g. fractional knapsack using value/weight ratio). Dynamic Programming handles overlapping subproblems; 0/1 knapsack solved with table DP[i][w] = max(DP[i-1][w], val[i] + DP[i-1][w-wt[i]]).
4. Graph Search: Kosaraju algorithm computes strongly connected components using two passes of DFS with transpose graph. Backtracking uses state space tree pruning with bounding functions (e.g. N-Queens non-attacking row/column/diagonal constraints).
5. Complexity: P consists of polynomial-time solvable problems; NP consists of polynomial-time verifiable problems. NP-Complete is in NP and NP-Hard (via polynomial-time reducibility).
`.trim();

export function Step2SyllabusUpload({ courseId, courseName, onParsed, onBack }: Step2Props) {
  const [syllabusText, setSyllabusText] = useState('');
  const [file, setFile] = useState<File | null>(null);

  // Partitioning configuration
  const [partsPerModule, setPartsPerModule] = useState<number>(4);
  const [moduleCount, setModuleCount] = useState<number>(5);

  // Reference Text / Study Notes configuration
  const [referenceNotes, setReferenceNotes] = useState<string>('');
  const [notesFile, setNotesFile] = useState<File | null>(null);
  const [activeNotesTab, setActiveNotesTab] = useState<'text' | 'file'>('text');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parsingStatus, setParsingStatus] = useState<string>('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setError('');
    }
  };

  const handleNotesFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setNotesFile(selected);
      setError('');
    }
  };

  const handleLoadSample = () => {
    setSyllabusText(SAMPLE_ALGORITHMS_SYLLABUS.trim());
    setFile(null);
    setError('');
  };

  const handleLoadSampleNotes = () => {
    setReferenceNotes(SAMPLE_STUDY_NOTES);
    setNotesFile(null);
    setActiveNotesTab('text');
  };

  const partLabels = Array.from({ length: partsPerModule }, (_, idx) => getPartLetter(idx));

  const handleParse = async () => {
    setError('');
    if (!file && (!syllabusText || syllabusText.trim().length < 20)) {
      setError('Please upload a PDF/DOCX file or paste syllabus text.');
      return;
    }

    setLoading(true);
    setParsingStatus(`Analyzing syllabus with Gemini AI into ${moduleCount} modules with ${partsPerModule} parts each...`);

    try {
      const customKey = localStorage.getItem('GEMINI_CUSTOM_KEY') || undefined;

      let res: Response;
      if (file || notesFile) {
        const formData = new FormData();
        if (file) formData.append('file', file);
        if (syllabusText) formData.append('syllabusText', syllabusText);
        if (notesFile) formData.append('notesFile', notesFile);
        if (referenceNotes) formData.append('referenceNotes', referenceNotes);
        formData.append('partsPerModule', String(partsPerModule));
        formData.append('moduleCount', String(moduleCount));
        if (customKey) formData.append('customApiKey', customKey);

        res = await fetch(`/api/courses/${courseId}/parse-syllabus`, {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await fetch(`/api/courses/${courseId}/parse-syllabus`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            syllabusText,
            referenceNotes,
            partsPerModule,
            moduleCount,
            customApiKey: customKey,
          }),
        });
      }

      setParsingStatus(`Balancing ${partsPerModule} parts (${partLabels.join(', ')}) per module...`);

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to parse syllabus');
      }

      if (!data.modules || data.modules.length === 0) {
        throw new Error('Syllabus parser did not yield any modules. Please refine syllabus text.');
      }

      // Attach reference notes to each module so they persist into Step 3
      const modulesWithNotes = data.modules.map((m: ModuleDefinition) => ({
        ...m,
        referenceNotes: m.referenceNotes || referenceNotes || '',
      }));

      onParsed(modulesWithNotes);
    } catch (err: any) {
      console.error('Parse error:', err);
      setError(err.message || 'Error occurred while processing syllabus.');
    } finally {
      setLoading(false);
      setParsingStatus('');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Main Syllabus Input Box */}
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-5 h-5 text-blue-600" />
              Step 2: Syllabus &amp; Module Configuration for &ldquo;{courseName}&rdquo;
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Upload your syllabus, configure how many parts each module should be divided into, and provide reference notes to guarantee questions stay in syllabus.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-2 rounded-lg self-start sm:self-auto transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Load Sample Syllabus
          </button>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Upload Zone */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
          {/* File Dropzone */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
              Option A: Upload Official Syllabus (PDF or DOCX)
            </label>
            <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 flex flex-col items-center justify-center text-center bg-slate-50/50 hover:bg-blue-50/30 transition-all cursor-pointer relative min-h-[200px]">
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3">
                <FileUp className="w-6 h-6" />
              </div>
              {file ? (
                <div>
                  <p className="text-sm font-semibold text-slate-800 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{(file.size / 1024).toFixed(1)} KB • Click to change</p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium text-slate-700">Click or drag &amp; drop syllabus file here</p>
                  <p className="text-xs text-slate-400 mt-1">Supports PDF and Word (.docx) documents</p>
                </div>
              )}
            </div>
          </div>

          {/* Raw Text Box */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
              Option B: Paste Syllabus Text
            </label>
            <textarea
              rows={8}
              value={syllabusText}
              onChange={(e) => {
                setSyllabusText(e.target.value);
                if (file) setFile(null);
              }}
              placeholder="Paste syllabus text here. Mention Modules 1 to 5 or topic outlines..."
              className="w-full p-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* 2. Partitioning Settings: Ask user how many parts needed */}
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            Module Partitioning Settings (How much do you need?)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Specify how many parts each module should be divided into, rather than assuming a fixed 4 parts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {/* Parts per module */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              How many parts should each module be divided into? *
            </label>
            <div className="flex flex-wrap gap-2">
              {[2, 3, 4, 5, 6].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPartsPerModule(num)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                    partsPerModule === num
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                  }`}
                >
                  {num} Parts ({Array.from({ length: num }, (_, i) => getPartLetter(i)).join(', ')})
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">
              Current selection: Each module will be partitioned into{' '}
              <strong className="text-blue-700">{partsPerModule} balanced parts ({partLabels.join(', ')})</strong>.
            </p>
          </div>

          {/* Number of modules */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Total Number of Modules in Syllabus
            </label>
            <div className="flex flex-wrap gap-2">
              {[3, 4, 5, 6].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setModuleCount(count)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                    moduleCount === count
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                  }`}
                >
                  {count} Modules
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">
              The syllabus text will be structured into <strong className="text-indigo-700">{moduleCount} distinct modules</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Reference Text & Study Notes Upload (Anti-Out-of-Syllabus Grounding) */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-emerald-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Reference Text &amp; Study Notes (Prevents Out-of-Syllabus Questions)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Upload textbook chapters, class PPTs, or lecture study notes. AI will strictly generate exam questions from this content so questions never drift outside what was taught.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSampleNotes}
              className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Load Sample Study Notes
            </button>
          </div>
        </div>

        {/* Notes Input Mode Tabs */}
        <div className="flex border-b border-slate-200 gap-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveNotesTab('text')}
            className={`pb-2 transition-all flex items-center gap-1.5 border-b-2 ${
              activeNotesTab === 'text'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Paste Study Notes / Textbook Text</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveNotesTab('file')}
            className={`pb-2 transition-all flex items-center gap-1.5 border-b-2 ${
              activeNotesTab === 'file'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Notes File (PDF / Word)</span>
          </button>
        </div>

        {activeNotesTab === 'text' ? (
          <div>
            <textarea
              rows={5}
              value={referenceNotes}
              onChange={(e) => setReferenceNotes(e.target.value)}
              placeholder="Paste lecture notes, textbook extracts, definitions, or slide summaries here. Generated questions will strictly conform to these notes..."
              className="w-full p-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs sm:text-sm font-mono bg-emerald-50/15"
            />
            {referenceNotes && (
              <p className="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {referenceNotes.length} characters of reference study notes loaded.
              </p>
            )}
          </div>
        ) : (
          <div className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-xl p-5 flex flex-col items-center justify-center text-center bg-emerald-50/20 cursor-pointer relative min-h-[140px]">
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleNotesFileChange}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
              <FileUp className="w-5 h-5" />
            </div>
            {notesFile ? (
              <div>
                <p className="text-sm font-semibold text-slate-800 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {notesFile.name}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {(notesFile.size / 1024).toFixed(1)} KB • Click to change
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs font-semibold text-slate-700">Click or drag &amp; drop study notes or textbook file here</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Supports PDF and Word (.docx) files</p>
              </div>
            )}
          </div>
        )}
      </div>

      {parsingStatus && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3 animate-pulse">
          <Sparkles className="w-5 h-5 text-blue-600 animate-spin" />
          <span className="text-sm font-medium text-blue-900">{parsingStatus}</span>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-white rounded-lg border"
          >
            Back to Setup
          </button>
        ) : <div />}

        <button
          type="button"
          onClick={handleParse}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/25 transition-all disabled:opacity-50"
        >
          <span>
            {loading
              ? 'Processing with Gemini...'
              : `Extract & Partition into ${moduleCount} Modules (${partsPerModule} Parts: ${partLabels.join(', ')})`}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

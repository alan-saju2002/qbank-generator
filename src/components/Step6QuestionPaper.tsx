'use client';

import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Replace,
  CheckSquare,
  Plus,
  Trash2,
  Settings,
  Sliders,
  Building,
  GraduationCap,
} from 'lucide-react';
import {
  ModulePaperSelection,
  PaperConfig,
  PaperGenerationResult,
  PartLabel,
  PartPairing,
  QuestionItem,
  VALID_PART_PAIRINGS,
} from '@/types';
import { addQuestionToPaper, removeQuestionFromPaper } from '@/lib/paperGenerator';

interface Step6Props {
  courseId: string;
  course: any;
  onPaperGenerated: (result: PaperGenerationResult, paperId: string) => void;
  onProceedToExport: () => void;
  onBack?: () => void;
}

export function Step6QuestionPaper({
  courseId,
  course,
  onPaperGenerated,
  onProceedToExport,
  onBack,
}: Step6Props) {
  const [setName, setSetName] = useState('Set A');

  // Manual Paper Structure & Question Counts Configuration (Modeled after university papers)
  const [partAQCount, setPartAQCount] = useState<number>(2); // 2 per module = 10 questions
  const [partAMarks, setPartAMarks] = useState<number>(3);   // 3 marks each = 30 marks
  const [partAInstruction, setPartAInstruction] = useState<string>(
    'Answer All Questions. Each question carries 3 marks.'
  );

  const [partBQCount, setPartBQCount] = useState<number>(2); // 2 per module (with OR choice)
  const [partBMarks, setPartBMarks] = useState<number>(6);   // 6 marks each
  const [partBChoiceMode, setPartBChoiceMode] = useState<'OR' | 'COMPULSORY'>('OR');
  const [partBInstruction, setPartBInstruction] = useState<string>(
    'Answer any one question from each module. Each question carries 6 marks.'
  );

  const [institutionName, setInstitutionName] = useState<string>(
    course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)'
  );
  const [examTitle, setExamTitle] = useState<string>(
    course.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)'
  );
  const [duration, setDuration] = useState<string>(course.examDuration || '3 Hours');

  // Computed total marks
  const numModules = course.modules?.length || 5;
  const totalPartAMarks = numModules * partAQCount * partAMarks;
  const totalPartBMarks = partBChoiceMode === 'OR' ? numModules * 1 * partBMarks : numModules * partBQCount * partBMarks;
  const totalMaxMarks = totalPartAMarks + totalPartBMarks;

  const [manualPairings, setManualPairings] = useState<Record<number, PartPairing>>({});
  const [currentPaper, setCurrentPaper] = useState<PaperGenerationResult | null>(null);
  const [currentPaperId, setCurrentPaperId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; moduleNumber?: number; partLabel?: PartLabel; marks?: number } | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Question Swap & Manual Add State
  const [swappingQuestion, setSwappingQuestion] = useState<QuestionItem | null>(null);
  const [swapCandidates, setSwapCandidates] = useState<QuestionItem[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);

  // Manual Add Question Modal State
  const [manualAddTarget, setManualAddTarget] = useState<{
    moduleNumber: number;
    section: 'partA' | 'partB';
  } | null>(null);

  const handleGeneratePaper = async (nameToGenerate = setName) => {
    setError(null);
    setSuccessMsg('');
    setLoading(true);

    try {
      const config: PaperConfig = {
        partAQuestionsPerModule: Number(partAQCount),
        partAMarksPerQuestion: Number(partAMarks),
        partAInstructions: partAInstruction,
        partBQuestionsPerModule: Number(partBQCount),
        partBMarksPerQuestion: Number(partBMarks),
        partBChoiceMode,
        partBInstructions: partBInstruction,
        institutionName,
        examTitle,
        maxMarks: totalMaxMarks,
        examDuration: duration,
      };

      const res = await fetch(`/api/courses/${courseId}/generate-paper`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          setName: nameToGenerate,
          manualPairings: Object.keys(manualPairings).length > 0 ? manualPairings : undefined,
          config,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setError({
          message: data.error,
          moduleNumber: data.moduleNumber,
          partLabel: data.partLabel,
          marks: data.marks,
        });
        return;
      }

      setCurrentPaper(data.paperResult);
      setCurrentPaperId(data.paperId);
      setSuccessMsg(`Question paper "${nameToGenerate}" generated successfully (${data.paperResult.allQuestions.length} questions, ${data.paperResult.totalMarks} marks)!`);
      onPaperGenerated(data.paperResult, data.paperId);
    } catch (err: any) {
      setError({ message: err.message || 'Error generating question paper' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSwapModal = async (question: QuestionItem) => {
    if (!currentPaperId) return;
    setSwappingQuestion(question);
    setLoadingCandidates(true);

    try {
      const res = await fetch(
        `/api/courses/${courseId}/papers/${currentPaperId}/swap?questionId=${question.id}`
      );
      const data = await res.json();
      if (data.success) {
        setSwapCandidates(data.candidates || []);
      }
    } catch (err) {
      console.error('Error fetching swap candidates:', err);
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleExecuteSwap = async (newQuestion: QuestionItem) => {
    if (!currentPaper || !currentPaperId || !swappingQuestion) return;

    try {
      const res = await fetch(`/api/courses/${courseId}/papers/${currentPaperId}/swap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldQuestionId: swappingQuestion.id,
          newQuestionId: newQuestion.id,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        alert(data.error || 'Failed to swap question');
        return;
      }

      const updatedModules = currentPaper.modules.map((mod) => {
        let threeMarkQuestions = mod.threeMarkQuestions.map((q) =>
          q.id === swappingQuestion.id ? newQuestion : q
        );
        let sixMarkQuestions = mod.sixMarkQuestions.map((q) =>
          q.id === swappingQuestion.id ? newQuestion : q
        );
        return { ...mod, threeMarkQuestions, sixMarkQuestions };
      });

      const updatedAllQuestions = currentPaper.allQuestions.map((q) =>
        q.id === swappingQuestion.id ? newQuestion : q
      );

      const updatedPaper: PaperGenerationResult = {
        ...currentPaper,
        modules: updatedModules,
        allQuestions: updatedAllQuestions,
      };

      setCurrentPaper(updatedPaper);
      setSwappingQuestion(null);
      setSuccessMsg(`Swapped question with valid approved alternative in Module ${newQuestion.moduleNumber} Part ${newQuestion.partLabel}.`);
    } catch (err: any) {
      alert(err.message || 'Error during question swap.');
    }
  };

  const handleRemoveQuestion = async (questionId: string) => {
    if (!currentPaper || !currentPaperId) return;
    if (!confirm('Are you sure you want to remove this question from the paper?')) return;

    const updated = removeQuestionFromPaper(currentPaper, questionId);
    setCurrentPaper(updated);

    // Save updated paper in database
    await fetch(`/api/courses/${courseId}/papers/${currentPaperId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedQuestionIds: updated.allQuestions.map((q) => q.id),
      }),
    });
  };

  const handleAddQuestionToSection = async (question: QuestionItem) => {
    if (!currentPaper || !currentPaperId || !manualAddTarget) return;

    const updated = addQuestionToPaper(
      currentPaper,
      manualAddTarget.moduleNumber,
      manualAddTarget.section,
      question
    );
    setCurrentPaper(updated);
    setManualAddTarget(null);

    // Save updated paper in database
    await fetch(`/api/courses/${courseId}/papers/${currentPaperId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedQuestionIds: updated.allQuestions.map((q) => q.id),
      }),
    });
  };

  // Find candidate questions in bank for manual addition
  const getManualAddCandidates = () => {
    if (!manualAddTarget || !course.questions) return [];
    const inPaperIds = new Set(currentPaper?.allQuestions.map((q) => q.id) || []);
    return course.questions.filter(
      (q: any) =>
        q.module?.number === manualAddTarget.moduleNumber &&
        q.status === 'approved' &&
        !inPaperIds.has(q.id)
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
            Step 6: University Question Paper Generator &amp; Part Configuration
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Configure the number of questions needed in each part, marks per question, and choice patterns (modeled directly on Autonomous University MCA / Engineering examination standards).
          </p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>Generation Blocked: Missing Approved Question</span>
            </div>
            <p className="text-xs text-red-800">{error.message}</p>
            {error.moduleNumber && error.partLabel && error.marks && (
              <div className="text-xs bg-white/80 p-2 rounded border border-red-200 font-mono">
                Required: Module {error.moduleNumber} • Part {error.partLabel} • {error.marks} Marks (Status: approved)
              </div>
            )}
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Paper Structure & Number of Questions in Each Part Configuration Panel */}
        <div className="bg-slate-50 p-5 rounded-xl border space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-600" />
              Configure Number of Questions &amp; Marks for Each Part
            </h3>
            <span className="text-xs font-mono font-bold bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full">
              Calculated Max Marks: {totalMaxMarks} Marks
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Paper Set Name
              </label>
              <input
                type="text"
                value={setName}
                onChange={(e) => setSetName(e.target.value)}
                placeholder="Set A"
                className="w-full px-3 py-1.5 border rounded-lg text-xs font-bold bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Part A: Questions per Module
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={partAQCount}
                  onChange={(e) => setPartAQCount(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 border rounded-lg text-xs font-bold text-center bg-white"
                />
                <span className="text-xs text-slate-500">
                  Total: <strong>{5 * partAQCount} Qs</strong>
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Part A: Marks per Question
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={partAMarks}
                  onChange={(e) => setPartAMarks(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 border rounded-lg text-xs font-bold text-center bg-white"
                />
                <span className="text-xs text-slate-500">
                  Subtotal: <strong>{totalPartAMarks}M</strong>
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Part B: Choice Pattern
              </label>
              <select
                value={partBChoiceMode}
                onChange={(e) => setPartBChoiceMode(e.target.value as 'OR' | 'COMPULSORY')}
                className="w-full px-2.5 py-1.5 border rounded-lg text-xs font-semibold bg-white"
              >
                <option value="OR">University Internal Choice (OR)</option>
                <option value="COMPULSORY">All Compulsory</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Part B: Questions per Module
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="4"
                  value={partBQCount}
                  onChange={(e) => setPartBQCount(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 border rounded-lg text-xs font-bold text-center bg-white"
                />
                <span className="text-xs text-slate-500">
                  Total: <strong>{5 * partBQCount} Qs</strong>
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Part B: Marks per Question
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={partBMarks}
                  onChange={(e) => setPartBMarks(Number(e.target.value))}
                  className="w-20 px-2.5 py-1.5 border rounded-lg text-xs font-bold text-center bg-white"
                />
                <span className="text-xs text-slate-500">
                  Subtotal: <strong>{totalPartBMarks}M</strong>
                </span>
              </div>
            </div>

            <div className="lg:col-span-2 flex items-end">
              <button
                type="button"
                onClick={() => handleGeneratePaper(setName)}
                disabled={loading}
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-md shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Generating Paper...' : `Generate Paper (${setName})`}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Generated Paper View */}
        {currentPaper && (
          <div className="space-y-6 pt-2">
            {/* Coverage Matrix Display */}
            <div className="bg-slate-50 rounded-xl p-5 border space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wide">
                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                  Complementary Coverage Matrix ({currentPaper.setName})
                </h3>
                <span className="text-xs text-emerald-700 font-semibold bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  100% Complementary Coverage Enforced
                </span>
              </div>

              <div className="overflow-x-auto">
                {(() => {
                  const paperPartLabels = Array.from(
                    new Set(
                      currentPaper.modules.flatMap((m) => [
                        ...m.threeMarkQuestions.map((q) => q.partLabel),
                        ...m.sixMarkQuestions.map((q) => q.partLabel),
                      ])
                    )
                  ).sort();
                  const displayParts = paperPartLabels.length > 0 ? paperPartLabels : ['A', 'B', 'C', 'D'];

                  return (
                    <table className="w-full text-center text-xs border bg-white rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b">
                          <th className="py-2 px-3 text-left">Module</th>
                          {displayParts.map((p) => (
                            <th key={p} className="py-2 px-3">Part {p}</th>
                          ))}
                          <th className="py-2 px-3">Manual Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {currentPaper.modules.map((mod) => {
                          const p3 = mod.threeMarkQuestions.map((q) => q.partLabel);
                          const p6 = mod.sixMarkQuestions.map((q) => q.partLabel);

                          return (
                            <tr key={mod.moduleNumber} className="hover:bg-slate-50">
                              <td className="py-2 px-3 text-left font-bold text-slate-800">
                                Module {mod.moduleNumber}
                              </td>
                              {displayParts.map((part) => {
                                const is3 = p3.includes(part);
                                const is6 = p6.includes(part);

                                return (
                                  <td key={part} className="py-2 px-3">
                                    {is3 && (
                                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                        Part A ({partAMarks}M)
                                      </span>
                                    )}
                                    {is6 && (
                                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                                        Part B ({partBMarks}M)
                                      </span>
                                    )}
                                  </td>
                                );
                              })}
                              <td className="py-2 px-3">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setManualAddTarget({ moduleNumber: mod.moduleNumber, section: 'partA' })}
                                className="px-1.5 py-0.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded text-[10px] font-semibold border border-blue-200"
                                title="Add question to Part A for this module"
                              >
                                + Add Part A
                              </button>
                              <button
                                type="button"
                                onClick={() => setManualAddTarget({ moduleNumber: mod.moduleNumber, section: 'partB' })}
                                className="px-1.5 py-0.5 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded text-[10px] font-semibold border border-purple-200"
                                title="Add question to Part B for this module"
                              >
                                + Add Part B
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                  );
                })()}
              </div>
            </div>

            {/* University Examination Paper Layout View (Exact model from PDF) */}
            <div className="border rounded-xl p-6 bg-white shadow-sm space-y-6">
              {/* Paper Top Headers */}
              <div className="border-b pb-4 space-y-1 text-center">
                <div className="flex justify-between text-xs font-mono font-bold text-slate-700 mb-2">
                  <span>Reg. No: .........................................</span>
                  <span>Name: .........................................</span>
                </div>
                <h3 className="font-extrabold text-base text-slate-900 uppercase">
                  {institutionName}
                </h3>
                <h4 className="font-bold text-xs text-slate-700">
                  {examTitle}
                </h4>
                <h5 className="font-bold text-sm text-blue-900">
                  {course.code} - {course.name}
                </h5>
                <div className="flex justify-between text-xs font-semibold text-slate-600 border-t border-b py-1 mt-2">
                  <span>Duration: {duration}</span>
                  <span>Set: {currentPaper.setName}</span>
                  <span>Max. Marks: {totalMaxMarks}</span>
                </div>
              </div>

              {/* Part A Section */}
              <div className="space-y-3">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                    Part A
                  </h4>
                  <p className="text-xs text-slate-500 italic">
                    {partAInstruction}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b">
                        <th className="py-2 px-3 w-14 text-center">Sl. No.</th>
                        <th className="py-2 px-3">Questions</th>
                        <th className="py-2 px-3 w-16 text-center">Mark</th>
                        <th className="py-2 px-3 w-16 text-center">CO</th>
                        <th className="py-2 px-3 w-24 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {currentPaper.modules.flatMap((m) => m.threeMarkQuestions).map((q, idx) => (
                        <tr key={q.id || idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-center font-bold text-slate-600 font-mono">
                            {idx + 1}.
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-800">
                            {q.text}
                          </td>
                          <td className="py-2 px-3 text-center font-bold font-mono">
                            {q.marks}
                          </td>
                          <td className="py-2 px-3 text-center font-mono font-semibold text-slate-600">
                            [{q.co}]
                          </td>
                          <td className="py-2 px-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenSwapModal(q)}
                                className="p-1 text-slate-400 hover:text-blue-600 rounded"
                                title="Swap question"
                              >
                                <Replace className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveQuestion(q.id)}
                                className="p-1 text-slate-400 hover:text-red-600 rounded"
                                title="Remove question"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Part B Section */}
              <div className="space-y-4 pt-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                    Part B
                  </h4>
                  <p className="text-xs text-slate-500 italic">
                    {partBInstruction}
                  </p>
                </div>

                {currentPaper.modules.map((mod, modIdx) => {
                  let qNumberStart = currentPaper.modules.reduce((sum, m) => sum + m.threeMarkQuestions.length, 0) + (modIdx * mod.sixMarkQuestions.length) + 1;

                  return (
                    <div key={mod.moduleNumber} className="border rounded-lg overflow-hidden">
                      <div className="bg-slate-100 px-3 py-1.5 font-bold text-xs text-slate-800 border-b flex justify-between items-center">
                        <span>Module {mod.moduleNumber}</span>
                        <button
                          type="button"
                          onClick={() => setManualAddTarget({ moduleNumber: mod.moduleNumber, section: 'partB' })}
                          className="text-[11px] font-semibold text-blue-600 hover:text-blue-800"
                        >
                          + Add Question to this Module
                        </button>
                      </div>

                      <div className="p-3 space-y-3">
                        {mod.sixMarkQuestions.map((q, qIdx) => (
                          <React.Fragment key={q.id || qIdx}>
                            {qIdx > 0 && partBChoiceMode === 'OR' && (
                              <div className="text-center font-bold text-xs text-slate-900 py-1 uppercase tracking-wider">
                                OR
                              </div>
                            )}

                            <div className="flex items-start justify-between gap-3 p-2 rounded bg-slate-50/50 hover:bg-slate-100/50 transition-colors">
                              <div className="flex gap-2 flex-1">
                                <span className="font-bold text-slate-600 font-mono text-xs w-6 shrink-0">
                                  {qNumberStart + qIdx}.
                                </span>
                                <p className="text-xs text-slate-800 font-medium">{q.text}</p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 text-xs">
                                <span className="font-bold font-mono text-purple-700">[{q.marks}M]</span>
                                <span className="font-mono text-slate-500">[{q.co}]</span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenSwapModal(q)}
                                  className="p-1 text-slate-400 hover:text-blue-600 rounded"
                                  title="Swap question"
                                >
                                  <Replace className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQuestion(q.id)}
                                  className="p-1 text-slate-400 hover:text-red-600 rounded"
                                  title="Remove question"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual Add Question Modal */}
      {manualAddTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">
                Add Question to Module {manualAddTarget.moduleNumber} ({manualAddTarget.section === 'partA' ? 'Part A' : 'Part B'})
              </h3>
              <button
                type="button"
                onClick={() => setManualAddTarget(null)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Select an approved question from the question bank to add to this module.
            </p>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {getManualAddCandidates().length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded">
                  No unused approved questions available for this module.
                </div>
              ) : (
                getManualAddCandidates().map((candidate: any) => (
                  <div
                    key={candidate.id}
                    className="p-3 border rounded-lg hover:border-blue-400 bg-white flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-slate-800">{candidate.text}</p>
                      <span className="text-[11px] text-slate-500 font-mono mt-0.5 block">
                        Part {candidate.partLabel} • {candidate.marks} Marks • {candidate.co} • {candidate.knowledgeLevel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddQuestionToSection(candidate)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded text-xs transition-colors shrink-0"
                    >
                      + Add to Paper
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setManualAddTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Swap Modal */}
      {swappingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Swap Question in Module {swappingQuestion.moduleNumber} Part {swappingQuestion.partLabel} ({swappingQuestion.marks} Marks)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select an approved candidate to swap with this question.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwappingQuestion(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border text-xs">
              <span className="text-slate-500 block font-semibold mb-1">Current Question:</span>
              <p className="font-medium text-slate-800">{swappingQuestion.text}</p>
              <span className="text-[11px] text-slate-500 font-mono mt-1 block">
                CO: {swappingQuestion.co} | Level: {swappingQuestion.knowledgeLevel}
              </span>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Available Approved Candidates:
              </h4>

              {loadingCandidates ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Loading candidates...
                </div>
              ) : swapCandidates.length === 0 ? (
                <div className="py-6 text-center text-xs text-amber-700 bg-amber-50 rounded-lg border border-amber-200">
                  No other approved questions available for Module {swappingQuestion.moduleNumber} Part {swappingQuestion.partLabel}.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {swapCandidates.map((candidate) => (
                    <div
                      key={candidate.id}
                      className="p-3 border rounded-lg hover:border-blue-400 bg-white flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-slate-800">{candidate.text}</p>
                        <span className="text-[11px] text-slate-500 font-mono mt-0.5 block">
                          Level: {candidate.knowledgeLevel} | CO: {candidate.co}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleExecuteSwap(candidate)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded text-xs transition-colors shrink-0"
                      >
                        Select &amp; Swap
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSwappingQuestion(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="flex justify-between items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-white rounded-lg border"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Question Bank</span>
          </button>
        ) : <div />}

        <button
          type="button"
          onClick={onProceedToExport}
          disabled={!currentPaper}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/25 transition-all disabled:opacity-50"
        >
          <span>Proceed to Export Documents</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

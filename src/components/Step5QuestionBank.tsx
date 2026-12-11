'use client';

import React, { useState } from 'react';
import {
  Database,
  Sparkles,
  Plus,
  Filter,
  Check,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Edit,
  Trash2,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Search,
  BookOpen,
  ShieldCheck,
  FileText,
  Clock,
  Layers,
  Sliders,
  Minus,
  HelpCircle,
  Info,
  Settings2,
  UploadCloud,
  Paperclip,
  Loader2,
  Zap,
} from 'lucide-react';
import { KnowledgeLevelCode, PartLabel, QuestionItem, QuestionQuotaConfig } from '@/types';

interface Step5Props {
  courseId: string;
  initialQuestions: QuestionItem[];
  modules: {
    id: string;
    number: number;
    title: string;
    syllabusText?: string;
    referenceNotes?: string;
    coMappings: string;
    parts?: { id?: string; label: string; title?: string; topics?: string; referenceNotes?: string }[];
  }[];
  kLevels: { code: string; name: string }[];
  cos: { code: string; description: string }[];
  onRefreshCourse: () => void;
  onProceedToPaper: () => void;
  onBack?: () => void;
}

export function Step5QuestionBank({
  courseId,
  initialQuestions,
  modules,
  kLevels,
  cos,
  onRefreshCourse,
  onProceedToPaper,
  onBack,
}: Step5Props) {
  const [questions, setQuestions] = useState<QuestionItem[]>(initialQuestions);
  const [generatingAll, setGeneratingAll] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Question Quotas per part (asked from user)
  const [threeMarksPerPart, setThreeMarksPerPart] = useState<number>(2);
  const [sixMarksPerPart, setSixMarksPerPart] = useState<number>(2);
  const [isQuotaModalOpen, setIsQuotaModalOpen] = useState(false);
  const [customPartQuotas, setCustomPartQuotas] = useState<Record<string, { threeMarks: number; sixMarks: number }>>({});
  const [showAdvancedQuotas, setShowAdvancedQuotas] = useState(false);

  // Reference notes / study notes for strict question grounding
  const notesDelimiter = '\n\n--- REFERENCE STUDY NOTES ---\n';
  const initialExtractedNotes = modules
    .map((m) => {
      if (m.syllabusText && m.syllabusText.includes(notesDelimiter)) {
        return m.syllabusText.split(notesDelimiter)[1] || '';
      }
      return m.referenceNotes || '';
    })
    .filter(Boolean)
    .join('\n\n');

  const [referenceNotes, setReferenceNotes] = useState<string>(initialExtractedNotes);
  const [showNotesPanel, setShowNotesPanel] = useState(false);

  // Module and Part-specific reference notes maps
  const [moduleReferenceNotes, setModuleReferenceNotes] = useState<Record<number, string>>(() => {
    const map: Record<number, string> = {};
    modules.forEach((m) => {
      let notes = m.referenceNotes || '';
      if (!notes && m.syllabusText?.includes(notesDelimiter)) {
        notes = m.syllabusText.split(notesDelimiter)[1] || '';
      }
      map[m.number] = notes;
    });
    return map;
  });

  const [partReferenceNotes, setPartReferenceNotes] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    modules.forEach((m) => {
      m.parts?.forEach((p) => {
        if (p.referenceNotes) {
          map[`${m.number}_${p.label}`] = p.referenceNotes;
        }
      });
    });
    return map;
  });

  const [selectedTargetModule, setSelectedTargetModule] = useState<number | 'all'>('all');
  const [selectedTargetPart, setSelectedTargetPart] = useState<string>('all');
  const [uploadingScopeFile, setUploadingScopeFile] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'approved'>('all');
  const [selectedModule, setSelectedModule] = useState<number | 'all'>('all');
  const [selectedPart, setSelectedPart] = useState<string>('all');
  const [selectedMarks, setSelectedMarks] = useState<number | 'all'>('all');
  const [selectedKLevel, setSelectedKLevel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);

  // New question form state
  const [newModuleId, setNewModuleId] = useState(modules[0]?.id || '');
  const [newPartLabel, setNewPartLabel] = useState<PartLabel>('A');
  const [newText, setNewText] = useState('');
  const [newMarks, setNewMarks] = useState<3 | 6>(3);
  const [newCO, setNewCO] = useState(cos[0]?.code || 'CO1');
  const [newKLevel, setNewKLevel] = useState(kLevels[0]?.code || 'K1');
  const [newAnswerOutline, setNewAnswerOutline] = useState('');

  // Filter questions
  const filteredQuestions = questions.filter((q) => {
    if (statusFilter !== 'all' && q.status !== statusFilter) return false;
    if (selectedModule !== 'all' && q.moduleNumber !== selectedModule) return false;
    if (selectedPart !== 'all' && q.partLabel !== selectedPart) return false;
    if (selectedMarks !== 'all' && q.marks !== selectedMarks) return false;
    if (selectedKLevel !== 'all' && q.knowledgeLevel !== selectedKLevel) return false;
    if (searchQuery.trim()) {
      const lower = searchQuery.toLowerCase();
      return (
        q.text.toLowerCase().includes(lower) ||
        q.co.toLowerCase().includes(lower) ||
        (q.answerOutline && q.answerOutline.toLowerCase().includes(lower))
      );
    }
    return true;
  });

  const approvedCount = questions.filter((q) => q.status === 'approved').length;
  const draftCount = questions.filter((q) => q.status === 'draft').length;
  const progressPercent = questions.length > 0 ? Math.round((approvedCount / questions.length) * 100) : 0;

  // Dynamic modules with parts for quota calculation
  const allModulesWithParts = modules.map((m) => ({
    ...m,
    parts: m.parts && m.parts.length > 0 ? m.parts : [
      { label: 'A', title: 'Part A' },
      { label: 'B', title: 'Part B' },
      { label: 'C', title: 'Part C' },
      { label: 'D', title: 'Part D' },
    ],
  }));

  const totalPartsCount = allModulesWithParts.reduce((acc, m) => acc + m.parts.length, 0);

  const calculateTotals = (targetMod: number | 'all' = selectedTargetModule, targetPart: string | 'all' = selectedTargetPart) => {
    let t3 = 0;
    let t6 = 0;
    const mods = targetMod !== 'all'
      ? allModulesWithParts.filter((m) => m.number === targetMod)
      : allModulesWithParts;

    for (const m of mods) {
      const parts = targetPart !== 'all'
        ? m.parts.filter((p) => p.label === targetPart)
        : m.parts;

      for (const p of parts) {
        const key = `${m.number}_${p.label}`;
        const custom = customPartQuotas[key];
        t3 += custom?.threeMarks ? Number(custom.threeMarks) : threeMarksPerPart;
        t6 += custom?.sixMarks ? Number(custom.sixMarks) : sixMarksPerPart;
      }
    }
    return { t3, t6, total: t3 + t6 };
  };

  const totals = calculateTotals('all', 'all');
  const scopedTotals = calculateTotals(selectedTargetModule, selectedTargetPart);

  const handleUploadNotesForScope = async (e: React.ChangeEvent<HTMLInputElement>, modNum: number, partLbl?: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingScopeFile(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/extract-text', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to extract text from file');

      if (partLbl && partLbl !== 'all') {
        const key = `${modNum}_${partLbl}`;
        const existing = partReferenceNotes[key]?.trim() || '';
        const updated = existing ? `${existing}\n\n[Uploaded Notes: ${file.name}]:\n${data.text}` : data.text;
        setPartReferenceNotes((prev) => ({ ...prev, [key]: updated }));
      } else {
        const existing = moduleReferenceNotes[modNum]?.trim() || '';
        const updated = existing ? `${existing}\n\n[Uploaded Notes: ${file.name}]:\n${data.text}` : data.text;
        setModuleReferenceNotes((prev) => ({ ...prev, [modNum]: updated }));
      }
      setSuccessMsg(`Extracted ${data.charCount.toLocaleString()} chars from "${file.name}" for ${partLbl && partLbl !== 'all' ? `Module ${modNum} - Part ${partLbl}` : `Module ${modNum}`}.`);
    } catch (err: any) {
      setError(err.message || 'Error extracting file text');
    } finally {
      setUploadingScopeFile(false);
      e.target.value = '';
    }
  };

  const handleGenerateQuestions = async (scope?: { moduleNumber?: number; partLabel?: string }) => {
    setError('');
    setSuccessMsg('');
    setGeneratingAll(true);
    setIsQuotaModalOpen(false);

    try {
      const customKey = localStorage.getItem('GEMINI_CUSTOM_KEY') || undefined;
      const targetMod = scope?.moduleNumber ?? (selectedTargetModule !== 'all' ? Number(selectedTargetModule) : undefined);
      const targetPart = scope?.partLabel ?? (selectedTargetPart !== 'all' ? selectedTargetPart : undefined);

      let effectiveNotes = '';
      if (targetMod && targetPart && targetPart !== 'all') {
        const key = `${targetMod}_${targetPart}`;
        effectiveNotes = partReferenceNotes[key] || moduleReferenceNotes[targetMod] || referenceNotes;
      } else if (targetMod) {
        effectiveNotes = moduleReferenceNotes[targetMod] || referenceNotes;
      } else {
        effectiveNotes = referenceNotes;
      }

      const res = await fetch(`/api/courses/${courseId}/generate-qbank`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customApiKey: customKey,
          targetModuleNumber: targetMod,
          targetPartLabel: targetPart && targetPart !== 'all' ? targetPart : undefined,
          referenceNotes: effectiveNotes || undefined,
          threeMarksPerPart,
          sixMarksPerPart,
          customPartQuotas: Object.keys(customPartQuotas).length > 0 ? customPartQuotas : undefined,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to generate questions');
      }

      const targetLabelDesc = targetMod && targetPart && targetPart !== 'all'
        ? `Module ${targetMod} - Part ${targetPart}`
        : targetMod
        ? `Module ${targetMod}`
        : 'All Modules';

      setSuccessMsg(
        `Generated ${data.generatedCount} questions for ${targetLabelDesc}! All questions are in 'Draft' mode. Please review each question and click 'Approve' to add it to your verified Question Bank.`
      );
      onRefreshCourse();
    } catch (err: any) {
      setError(err.message || 'Error generating question bank.');
    } finally {
      setGeneratingAll(false);
    }
  };

  const handleGenerateAll = () => handleGenerateQuestions();

  const handleRegenerateQuestion = async (questionId: string) => {
    setRegeneratingId(questionId);
    setError('');

    try {
      const customKey = localStorage.getItem('GEMINI_CUSTOM_KEY') || undefined;
      const res = await fetch(`/api/courses/${courseId}/questions/${questionId}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customApiKey: customKey,
          referenceNotes: referenceNotes || undefined,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to regenerate question');
      }

      setQuestions((prev) =>
        prev.map((q) => (q.id === questionId ? { ...q, ...data.question } : q))
      );
      setSuccessMsg('Question regenerated successfully. You can now verify and approve it.');
    } catch (err: any) {
      setError(err.message || 'Error regenerating question.');
    } finally {
      setRegeneratingId(null);
    }
  };

  // Individual Question Approval
  const handleApproveQuestion = async (q: QuestionItem) => {
    setApprovingId(q.id);
    try {
      const res = await fetch(`/api/courses/${courseId}/questions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: q.id, status: 'approved' }),
      });
      const data = await res.json();
      if (data.success) {
        setQuestions((prev) =>
          prev.map((item) => (item.id === q.id ? { ...item, status: 'approved' } : item))
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setApprovingId(null);
    }
  };

  // Individual Question Unapprove (revert to draft)
  const handleUnapproveQuestion = async (q: QuestionItem) => {
    setApprovingId(q.id);
    try {
      const res = await fetch(`/api/courses/${courseId}/questions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: q.id, status: 'draft' }),
      });
      const data = await res.json();
      if (data.success) {
        setQuestions((prev) =>
          prev.map((item) => (item.id === q.id ? { ...item, status: 'draft' } : item))
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setApprovingId(null);
    }
  };

  const handleBulkApprove = async () => {
    try {
      const res = await fetch(`/api/courses/${courseId}/questions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulk-approve' }),
      });
      const data = await res.json();
      if (data.success) {
        setQuestions((prev) => prev.map((q) => ({ ...q, status: 'approved' })));
        setSuccessMsg('All questions have been verified and marked as approved.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;
    try {
      const res = await fetch(`/api/courses/${courseId}/questions?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setQuestions((prev) => prev.filter((q) => q.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/courses/${courseId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleId: newModuleId,
          partLabel: newPartLabel,
          text: newText,
          marks: newMarks,
          co: newCO,
          knowledgeLevel: newKLevel,
          answerOutline: newAnswerOutline,
          status: 'approved',
          source: 'manual',
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setQuestions((prev) => [...prev, data.question]);
      setIsAddModalOpen(false);
      setNewText('');
      setNewAnswerOutline('');
      setSuccessMsg('Manual question added and approved.');
    } catch (err: any) {
      alert(err.message || 'Error adding question');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent, alsoApprove = false) => {
    e.preventDefault();
    if (!editingQuestion) return;

    try {
      const res = await fetch(`/api/courses/${courseId}/questions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingQuestion.id,
          text: editingQuestion.text,
          marks: editingQuestion.marks,
          co: editingQuestion.co,
          knowledgeLevel: editingQuestion.knowledgeLevel,
          status: alsoApprove ? 'approved' : editingQuestion.status,
          answerOutline: editingQuestion.answerOutline,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setQuestions((prev) =>
        prev.map((q) => (q.id === editingQuestion.id ? { ...q, ...data.question } : q))
      );
      setEditingQuestion(null);
      setSuccessMsg(alsoApprove ? 'Question updated and approved!' : 'Question updated.');
    } catch (err: any) {
      alert(err.message || 'Error saving question');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-4">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              Step 5: Question Bank &amp; Individual Verification
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Verify and approve questions individually to ensure they strictly conform to the syllabus and study notes before question paper generation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsQuotaModalOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1.5"
              title="Configure question quota per part"
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-600" />
              <span>Quotas: {threeMarksPerPart}×3m, {sixMarksPerPart}×6m / part</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNotesPanel(!showNotesPanel)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 ${
                showNotesPanel || referenceNotes
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{referenceNotes ? 'Study Notes Active' : 'Reference Notes'}</span>
            </button>

            <button
              type="button"
              onClick={handleBulkApprove}
              className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
              title="Bulk approve all questions"
            >
              <Check className="w-3.5 h-3.5" />
              Bulk Approve All
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Manual Q
            </button>

            <button
              type="button"
              onClick={() => setIsQuotaModalOpen(true)}
              disabled={generatingAll}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm shadow-blue-500/25 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{generatingAll ? 'Generating with Gemini...' : 'Generate Questions'}</span>
            </button>
          </div>
        </div>

        {/* Reference Notes Grounding Panel (Collapsible) */}
        {showNotesPanel && (
          <div className="p-4 bg-emerald-50/40 border border-emerald-200 rounded-xl space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Reference Text &amp; Study Notes for Question Generation (Strict Grounding)
              </span>
              <span className="text-[11px] text-emerald-700">
                Guarantees questions do not go out of syllabus
              </span>
            </div>
            <textarea
              rows={3}
              value={referenceNotes}
              onChange={(e) => setReferenceNotes(e.target.value)}
              placeholder="Paste or edit the reference text, study notes, or textbook summaries. Questions will be strictly generated from these topics..."
              className="w-full p-2.5 text-xs text-slate-800 bg-white border border-emerald-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            <p className="text-[11px] text-emerald-700">
              When you click &ldquo;Generate Questions&rdquo; or regenerate any question, Gemini strictly adheres to this reference text.
            </p>
          </div>
        )}

        {/* Question Quotas Status Banner */}
        <div className="p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between text-xs text-indigo-900 gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-600 flex-shrink-0" />
            <span className="font-bold">Active Question Quotas per Part:</span>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-800 font-semibold rounded font-mono">
              {threeMarksPerPart} × 3-Marks
            </span>
            <span className="px-2 py-0.5 bg-purple-100 text-purple-800 font-semibold rounded font-mono">
              {sixMarksPerPart} × 6-Marks
            </span>
            <span className="text-slate-500 font-medium">
              ({totals.t3} of 3m + {totals.t6} of 6m = {totals.total} total questions across {totalPartsCount} parts)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsQuotaModalOpen(true)}
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline flex items-center gap-1"
          >
            Change Quotas
          </button>
        </div>

        {/* Empty State: Interactive Quota Setup Card */}
        {questions.length === 0 && (
          <div className="p-6 bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-white border-2 border-dashed border-blue-200 rounded-2xl space-y-6 text-center max-w-2xl mx-auto my-4 animate-in fade-in">
            <div className="space-y-2">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mx-auto shadow-sm">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Generate Your Question Bank
              </h3>
              <p className="text-xs text-slate-600 max-w-lg mx-auto">
                How many questions do you need from each syllabus part for 3-mark and 6-mark categories? Set your desired quota below:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
              {/* 3-Mark Quota Box */}
              <div className="p-4 bg-white border border-blue-100 rounded-xl shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-900">3-Mark Questions / Part</span>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-100 text-blue-700 rounded">
                    Short Answer
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Definitions, formulas, fundamental distinctions (Bloom&apos;s K1 / K2).
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setThreeMarksPerPart((v) => Math.max(1, v - 1))}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-xl font-bold font-mono text-blue-700 w-10 text-center">
                    {threeMarksPerPart}
                  </span>
                  <button
                    type="button"
                    onClick={() => setThreeMarksPerPart((v) => Math.min(10, v + 1))}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 flex items-center justify-center"
                  >
                    +
                  </button>
                  <div className="flex gap-1 ml-auto">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setThreeMarksPerPart(num)}
                        className={`px-2 py-0.5 text-xs rounded font-medium ${
                          threeMarksPerPart === num
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 6-Mark Quota Box */}
              <div className="p-4 bg-white border border-purple-100 rounded-xl shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-900">6-Mark Questions / Part</span>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-purple-100 text-purple-700 rounded">
                    Descriptive
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Architectural diagrams, algorithms, and comparative evaluation (K2 / K3 / K4).
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSixMarksPerPart((v) => Math.max(1, v - 1))}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-xl font-bold font-mono text-purple-700 w-10 text-center">
                    {sixMarksPerPart}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSixMarksPerPart((v) => Math.min(10, v + 1))}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 flex items-center justify-center"
                  >
                    +
                  </button>
                  <div className="flex gap-1 ml-auto">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setSixMarksPerPart(num)}
                        className={`px-2 py-0.5 text-xs rounded font-medium ${
                          sixMarksPerPart === num
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Live calculation banner */}
            <div className="p-3 bg-white border rounded-xl flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
              <div>
                <span className="font-semibold text-slate-800">{totalPartsCount} Parts</span> across {modules.length} Modules
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-blue-700 font-bold">{totals.t3} of 3m</span>
                <span>+</span>
                <span className="font-mono text-purple-700 font-bold">{totals.t6} of 6m</span>
                <span>=</span>
                <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 font-bold rounded-full font-mono">
                  {totals.total} Total Questions
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateAll}
              disabled={generatingAll}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 mx-auto disabled:opacity-50"
            >
              <Sparkles className="w-5 h-5" />
              <span>{generatingAll ? 'Generating with Gemini...' : `Generate ${totals.total} Questions Now`}</span>
            </button>
          </div>
        )}

        {/* Verification Progress Bar */}
        <div className="p-4 bg-slate-50 border rounded-xl space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800">Verification &amp; Approval Progress:</span>
              <span className="px-2 py-0.5 rounded font-mono font-bold bg-emerald-100 text-emerald-800">
                {approvedCount} of {questions.length} Questions Approved ({progressPercent}%)
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>Pending Review: {draftCount}</span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 ml-2" />
              <span>Approved: {approvedCount}</span>
            </div>
          </div>

          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden flex">
            <div
              className="bg-emerald-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
            <div
              className="bg-amber-400 transition-all duration-300"
              style={{ width: `${100 - progressPercent}%` }}
            />
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg flex items-center justify-between">
            <span>{successMsg}</span>
            <button
              type="button"
              onClick={() => setSuccessMsg('')}
              className="text-xs text-emerald-600 hover:underline font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Verification Status Tabs & Filters */}
        <div className="space-y-3">
          {/* Status Tabs */}
          <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>All Questions</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-700 text-slate-100">
                {questions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('draft')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                statusFilter === 'draft'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pending Verification</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-700 text-white">
                {draftCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('approved')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                statusFilter === 'approved'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verified &amp; Approved</span>
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-700 text-white">
                {approvedCount}
              </span>
            </button>
          </div>

          {/* Secondary Filters Toolbar */}
          <div className="p-3 bg-slate-50 rounded-xl border flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-1 text-slate-500">
              <Filter className="w-3.5 h-3.5" />
              <span className="font-semibold">Filter:</span>
            </div>

            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="px-2 py-1 bg-white border rounded font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              <option value="all">All Modules</option>
              {modules.map((m) => (
                <option key={m.number} value={m.number}>
                  Module {m.number}
                </option>
              ))}
            </select>

            <select
              value={selectedPart}
              onChange={(e) => setSelectedPart(e.target.value)}
              className="px-2 py-1 bg-white border rounded font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              <option value="all">All Parts</option>
              {['A', 'B', 'C', 'D', 'E', 'F'].map((lbl) => (
                <option key={lbl} value={lbl}>
                  Part {lbl}
                </option>
              ))}
            </select>

            <select
              value={selectedMarks}
              onChange={(e) => setSelectedMarks(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="px-2 py-1 bg-white border rounded font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              <option value="all">All Marks</option>
              <option value={3}>3 Marks</option>
              <option value={6}>6 Marks</option>
            </select>

            <select
              value={selectedKLevel}
              onChange={(e) => setSelectedKLevel(e.target.value)}
              className="px-2 py-1 bg-white border rounded font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              <option value="all">All K-Levels</option>
              {kLevels.map((k) => (
                <option key={k.code} value={k.code}>
                  {k.code} - {k.name}
                </option>
              ))}
            </select>

            <div className="flex-1 min-w-[180px] relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                placeholder="Search question text or CO..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1 bg-white border rounded focus:ring-1 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Active Module / Part Grounding & Targeted Generation Toolbar */}
          {(selectedModule !== 'all' || selectedPart !== 'all') && (
            <div className="p-3 bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-white border border-blue-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded font-bold text-xs bg-blue-600 text-white shadow-sm">
                    {selectedModule !== 'all' && `Module ${selectedModule}`}
                    {selectedModule !== 'all' && selectedPart !== 'all' && ' • '}
                    {selectedPart !== 'all' && `Part ${selectedPart}`}
                  </span>
                  <span className="text-xs font-bold text-slate-800">
                    {selectedModule !== 'all' && modules.find((m) => m.number === selectedModule)?.title}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Study Notes Grounding:{' '}
                    {selectedModule !== 'all' && selectedPart !== 'all' && partReferenceNotes[`${selectedModule}_${selectedPart}`]
                      ? `Part ${selectedPart} exclusive notes (${partReferenceNotes[`${selectedModule}_${selectedPart}`].length.toLocaleString()} chars)`
                      : selectedModule !== 'all' && moduleReferenceNotes[selectedModule]
                      ? `Module ${selectedModule} reference notes (${moduleReferenceNotes[selectedModule].length.toLocaleString()} chars)`
                      : 'None uploaded (using syllabus topics)'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTargetModule(selectedModule);
                    setSelectedTargetPart(selectedPart);
                    setIsQuotaModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Notes &amp; Quotas</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedTargetModule(selectedModule);
                    setSelectedTargetPart(selectedPart);
                    handleGenerateQuestions({
                      moduleNumber: selectedModule !== 'all' ? selectedModule : undefined,
                      partLabel: selectedPart !== 'all' ? selectedPart : undefined,
                    });
                  }}
                  disabled={generatingAll}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>
                    {generatingAll
                      ? 'Generating...'
                      : selectedPart !== 'all'
                      ? `Generate for Part ${selectedPart}`
                      : `Generate for Module ${selectedModule}`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Questions Table */}
        <div className="border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b font-semibold">
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3 w-24">Mod / Part</th>
                  <th className="py-2.5 px-3">Question Text &amp; Answer Outline</th>
                  <th className="py-2.5 px-3 w-16 text-center">Marks</th>
                  <th className="py-2.5 px-3 w-16 text-center">CO</th>
                  <th className="py-2.5 px-3 w-16 text-center">Level</th>
                  <th className="py-2.5 px-3 w-36 text-center">Verification &amp; Approval</th>
                  <th className="py-2.5 px-3 w-24 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredQuestions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-400">
                      No questions match the current filter. Click &ldquo;Generate Questions&rdquo; to populate the question bank.
                    </td>
                  </tr>
                ) : (
                  filteredQuestions.map((q, idx) => (
                    <tr
                      key={q.id || idx}
                      className={`hover:bg-slate-50 transition-colors ${
                        q.status === 'approved' ? 'bg-white' : 'bg-amber-50/25'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold text-slate-700">M{q.moduleNumber}</span>
                        <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                          Part {q.partLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <p className="font-medium text-slate-800 leading-snug">{q.text}</p>
                        {q.answerOutline && (
                          <p className="text-[11px] text-emerald-700 mt-1 italic">
                            Outline: {q.answerOutline}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded font-bold font-mono ${
                            q.marks === 3 ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'
                          }`}
                        >
                          {q.marks}M
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-600">
                        {q.co}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-1.5 py-0.5 bg-slate-100 border text-slate-700 font-mono rounded font-bold">
                          {q.knowledgeLevel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {q.status === 'approved' ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Approved
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUnapproveQuestion(q)}
                              disabled={approvingId === q.id}
                              className="text-[10px] text-slate-400 hover:text-amber-600 hover:underline"
                              title="Revert to draft"
                            >
                              Undo
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleApproveQuestion(q)}
                            disabled={approvingId === q.id}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all flex items-center justify-center gap-1 mx-auto"
                            title="Verify and add this question to the question bank"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{approvingId === q.id ? 'Approving...' : 'Approve'}</span>
                          </button>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleRegenerateQuestion(q.id)}
                            disabled={regeneratingId === q.id}
                            className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                            title="Regenerate with Gemini using study notes"
                          >
                            <RotateCcw className={`w-3.5 h-3.5 ${regeneratingId === q.id ? 'animate-spin' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingQuestion(q)}
                            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded"
                            title="Edit Question"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                            title="Delete Question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Manual Question Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleAddManual}
            className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 animate-in fade-in"
          >
            <h3 className="text-base font-bold text-slate-900">Add Manual Question</h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Module</label>
                <select
                  value={newModuleId}
                  onChange={(e) => setNewModuleId(e.target.value)}
                  className="w-full px-2.5 py-1.5 border rounded text-xs"
                >
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      Module {m.number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Part</label>
                <select
                  value={newPartLabel}
                  onChange={(e) => setNewPartLabel(e.target.value as PartLabel)}
                  className="w-full px-2.5 py-1.5 border rounded text-xs"
                >
                  {['A', 'B', 'C', 'D', 'E', 'F'].map((lbl) => (
                    <option key={lbl} value={lbl}>
                      Part {lbl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Marks</label>
                <select
                  value={newMarks}
                  onChange={(e) => setNewMarks(Number(e.target.value) as 3 | 6)}
                  className="w-full px-2.5 py-1.5 border rounded text-xs"
                >
                  <option value={3}>3 Marks</option>
                  <option value={6}>6 Marks</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">K-Level</label>
                <select
                  value={newKLevel}
                  onChange={(e) => setNewKLevel(e.target.value)}
                  className="w-full px-2.5 py-1.5 border rounded text-xs"
                >
                  {kLevels.map((k) => (
                    <option key={k.code} value={k.code}>
                      {k.code} - {k.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Question Text</label>
              <textarea
                required
                rows={3}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Enter question text..."
                className="w-full p-2 border rounded text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Answer Outline (Optional)
              </label>
              <textarea
                rows={2}
                value={newAnswerOutline}
                onChange={(e) => setNewAnswerOutline(e.target.value)}
                placeholder="Outline or solution steps for answer key..."
                className="w-full p-2 border rounded text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Add &amp; Approve Question
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Question Modal */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => handleEditSubmit(e, false)}
            className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 animate-in fade-in"
          >
            <h3 className="text-base font-bold text-slate-900">
              Edit Question (M{editingQuestion.moduleNumber} - Part {editingQuestion.partLabel})
            </h3>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Marks</label>
                <select
                  value={editingQuestion.marks}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      marks: Number(e.target.value) as 3 | 6,
                    })
                  }
                  className="w-full px-2.5 py-1.5 border rounded text-xs"
                >
                  <option value={3}>3 Marks</option>
                  <option value={6}>6 Marks</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">CO</label>
                <select
                  value={editingQuestion.co}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, co: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 border rounded text-xs"
                >
                  {cos.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">K-Level</label>
                <select
                  value={editingQuestion.knowledgeLevel}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      knowledgeLevel: e.target.value as KnowledgeLevelCode,
                    })
                  }
                  className="w-full px-2.5 py-1.5 border rounded text-xs"
                >
                  {kLevels.map((k) => (
                    <option key={k.code} value={k.code}>
                      {k.code} - {k.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Question Text</label>
              <textarea
                required
                rows={3}
                value={editingQuestion.text}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, text: e.target.value })
                }
                className="w-full p-2 border rounded text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Answer Outline
              </label>
              <textarea
                rows={2}
                value={editingQuestion.answerOutline || ''}
                onChange={(e) =>
                  setEditingQuestion({ ...editingQuestion, answerOutline: e.target.value })
                }
                className="w-full p-2 border rounded text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-slate-700 text-white rounded hover:bg-slate-800"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={(e) => handleEditSubmit(e, true)}
                className="px-4 py-2 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-700 flex items-center gap-1 font-bold"
              >
                <Check className="w-3.5 h-3.5" />
                Save &amp; Approve
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Question Quotas & Generation Modal */}
      {isQuotaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in my-8 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-blue-600" />
                  Question Bank Generator &amp; Scope Setup
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Upload study notes and references for each module/part and generate grounded questions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsQuotaModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Target Scope Selection */}
            <div className="p-3.5 bg-slate-50 border rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-blue-600" />
                  Target Generation Scope:
                </label>
                <span className="text-[11px] text-slate-500 font-medium">Generate for full bank or a single part</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target Module:</label>
                  <select
                    value={selectedTargetModule}
                    onChange={(e) => {
                      const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                      setSelectedTargetModule(val);
                      setSelectedTargetPart('all');
                    }}
                    className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Modules (Full Course Question Bank)</option>
                    {modules.map((m) => (
                      <option key={m.number} value={m.number}>
                        Module {m.number}: {m.title.slice(0, 35)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target Part:</label>
                  <select
                    value={selectedTargetPart}
                    disabled={selectedTargetModule === 'all'}
                    onChange={(e) => setSelectedTargetPart(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border rounded-lg focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    <option value="all">All Parts in this Module</option>
                    {selectedTargetModule !== 'all' &&
                      allModulesWithParts
                        .find((m) => m.number === selectedTargetModule)
                        ?.parts?.map((p) => (
                          <option key={p.label} value={p.label}>
                            Part {p.label}: {p.title?.slice(0, 35)}
                          </option>
                        ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Scope Reference Study Notes & File Upload */}
            <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-bold text-emerald-900">
                    {selectedTargetModule !== 'all' && selectedTargetPart !== 'all'
                      ? `Reference Notes for Module ${selectedTargetModule} - Part ${selectedTargetPart}`
                      : selectedTargetModule !== 'all'
                      ? `Reference Notes for Module ${selectedTargetModule}`
                      : 'Course Reference Study Notes (All Modules)'}
                  </span>
                </div>

                <label className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-lg cursor-pointer shadow-sm transition-colors self-start sm:self-auto">
                  {uploadingScopeFile ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>{uploadingScopeFile ? 'Extracting text...' : 'Upload Notes (PDF / Word / TXT)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={(e) => {
                      const mNum = selectedTargetModule !== 'all' ? selectedTargetModule : 1;
                      const pLbl = selectedTargetPart !== 'all' ? selectedTargetPart : undefined;
                      handleUploadNotesForScope(e, mNum, pLbl);
                    }}
                    disabled={uploadingScopeFile}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={3}
                value={
                  selectedTargetModule !== 'all' && selectedTargetPart !== 'all'
                    ? (partReferenceNotes[`${selectedTargetModule}_${selectedTargetPart}`] ?? (moduleReferenceNotes[selectedTargetModule] || ''))
                    : selectedTargetModule !== 'all'
                    ? (moduleReferenceNotes[selectedTargetModule] || '')
                    : referenceNotes
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (selectedTargetModule !== 'all' && selectedTargetPart !== 'all') {
                    setPartReferenceNotes((prev) => ({
                      ...prev,
                      [`${selectedTargetModule}_${selectedTargetPart}`]: val,
                    }));
                  } else if (selectedTargetModule !== 'all') {
                    setModuleReferenceNotes((prev) => ({
                      ...prev,
                      [selectedTargetModule]: val,
                    }));
                  } else {
                    setReferenceNotes(val);
                  }
                }}
                placeholder="Upload a PDF/Word file or paste specific lecture notes, textbooks, definitions, or formulas. Questions will be strictly grounded in this text..."
                className="w-full p-2.5 text-xs text-slate-800 bg-white border border-emerald-300 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />

              <div className="flex items-center justify-between text-[11px] text-emerald-700">
                <span>
                  Anti-out-of-syllabus guarantee: Questions will be generated strictly adhering to this material.
                </span>
                <span className="font-mono font-medium text-emerald-800">
                  {(selectedTargetModule !== 'all' && selectedTargetPart !== 'all'
                    ? (partReferenceNotes[`${selectedTargetModule}_${selectedTargetPart}`] || moduleReferenceNotes[selectedTargetModule] || '')
                    : selectedTargetModule !== 'all'
                    ? (moduleReferenceNotes[selectedTargetModule] || '')
                    : referenceNotes
                  ).length.toLocaleString()} chars
                </span>
              </div>
            </div>

            {/* Quota Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 3-Mark Quota */}
              <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-900">3-Mark Questions / Part</span>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-100 text-blue-700 rounded">
                    Short Answer
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Definitions, formulas, conceptual distinctions (Bloom&apos;s K1 / K2).
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setThreeMarksPerPart((v) => Math.max(1, v - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-blue-200 hover:bg-blue-100 font-bold text-blue-800 flex items-center justify-center shadow-sm"
                  >
                    -
                  </button>
                  <span className="text-2xl font-bold font-mono text-blue-800 w-12 text-center">
                    {threeMarksPerPart}
                  </span>
                  <button
                    type="button"
                    onClick={() => setThreeMarksPerPart((v) => Math.min(10, v + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-blue-200 hover:bg-blue-100 font-bold text-blue-800 flex items-center justify-center shadow-sm"
                  >
                    +
                  </button>
                  <div className="flex gap-1 ml-auto">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setThreeMarksPerPart(num)}
                        className={`px-2 py-1 text-xs rounded font-medium transition-colors ${
                          threeMarksPerPart === num
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white border text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 6-Mark Quota */}
              <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-900">6-Mark Questions / Part</span>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-purple-100 text-purple-700 rounded">
                    Descriptive
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Architectural diagrams, algorithms, and trade-off analysis (K2 / K3 / K4).
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSixMarksPerPart((v) => Math.max(1, v - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-purple-200 hover:bg-purple-100 font-bold text-purple-800 flex items-center justify-center shadow-sm"
                  >
                    -
                  </button>
                  <span className="text-2xl font-bold font-mono text-purple-800 w-12 text-center">
                    {sixMarksPerPart}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSixMarksPerPart((v) => Math.min(10, v + 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-purple-200 hover:bg-purple-100 font-bold text-purple-800 flex items-center justify-center shadow-sm"
                  >
                    +
                  </button>
                  <div className="flex gap-1 ml-auto">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setSixMarksPerPart(num)}
                        className={`px-2 py-1 text-xs rounded font-medium transition-colors ${
                          sixMarksPerPart === num
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'bg-white border text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Calculation Banner */}
            <div className="p-4 bg-slate-50 border rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Summary Breakdown for this Target</span>
                <span className="font-mono text-slate-500">
                  {selectedTargetModule !== 'all' && selectedTargetPart !== 'all'
                    ? `Module ${selectedTargetModule} - Part ${selectedTargetPart} (1 Part)`
                    : selectedTargetModule !== 'all'
                    ? `Module ${selectedTargetModule} (${allModulesWithParts.find((m) => m.number === selectedTargetModule)?.parts.length || 0} Parts)`
                    : `${modules.length} Modules • ${totalPartsCount} Total Parts`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 bg-white rounded-lg border">
                  <div className="text-slate-500 text-[11px]">3-Mark Questions</div>
                  <div className="text-base font-bold text-blue-700 font-mono mt-0.5">{scopedTotals.t3}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{scopedTotals.t3 / threeMarksPerPart} parts × {threeMarksPerPart}</div>
                </div>
                <div className="p-2 bg-white rounded-lg border">
                  <div className="text-slate-500 text-[11px]">6-Mark Questions</div>
                  <div className="text-base font-bold text-purple-700 font-mono mt-0.5">{scopedTotals.t6}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{scopedTotals.t6 / sixMarksPerPart} parts × {sixMarksPerPart}</div>
                </div>
                <div className="p-2 bg-blue-50/60 rounded-lg border border-blue-200">
                  <div className="text-blue-900 text-[11px] font-bold">Total to Generate</div>
                  <div className="text-base font-bold text-blue-900 font-mono mt-0.5">{scopedTotals.total}</div>
                  <div className="text-[10px] text-blue-700 font-mono">Draft for approval</div>
                </div>
              </div>
            </div>

            {/* Optional fine-grained customization per module / part */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvancedQuotas(!showAdvancedQuotas)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
              >
                {showAdvancedQuotas ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                <span>Customize quotas for specific modules or parts</span>
              </button>

              {showAdvancedQuotas && (
                <div className="mt-3 p-3 bg-slate-50 border rounded-xl space-y-3 max-h-52 overflow-y-auto">
                  <p className="text-[11px] text-slate-500">
                    Override default question counts for any specific part:
                  </p>
                  <div className="space-y-2">
                    {allModulesWithParts.map((mod) => (
                      <div key={mod.number} className="p-2 bg-white rounded-lg border space-y-1.5">
                        <div className="text-xs font-bold text-slate-800">Module {mod.number}: {mod.title}</div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {mod.parts.map((p) => {
                            const key = `${mod.number}_${p.label}`;
                            const custom = customPartQuotas[key];
                            return (
                              <div key={p.label} className="p-1.5 bg-slate-50 rounded border text-[11px] space-y-1">
                                <span className="font-bold text-slate-700">Part {p.label}</span>
                                <div className="flex items-center justify-between gap-1">
                                  <label className="text-[10px] text-blue-700 font-semibold">3m:</label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={10}
                                    value={custom?.threeMarks ?? threeMarksPerPart}
                                    onChange={(e) => {
                                      const val = Math.max(1, Number(e.target.value) || 1);
                                      setCustomPartQuotas((prev) => ({
                                        ...prev,
                                        [key]: {
                                          threeMarks: val,
                                          sixMarks: prev[key]?.sixMarks ?? sixMarksPerPart,
                                        },
                                      }));
                                    }}
                                    className="w-12 px-1 py-0.5 text-center text-xs border rounded bg-white"
                                  />
                                  <label className="text-[10px] text-purple-700 font-semibold">6m:</label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={10}
                                    value={custom?.sixMarks ?? sixMarksPerPart}
                                    onChange={(e) => {
                                      const val = Math.max(1, Number(e.target.value) || 1);
                                      setCustomPartQuotas((prev) => ({
                                        ...prev,
                                        [key]: {
                                          threeMarks: prev[key]?.threeMarks ?? threeMarksPerPart,
                                          sixMarks: val,
                                        },
                                      }));
                                    }}
                                    className="w-12 px-1 py-0.5 text-center text-xs border rounded bg-white"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t">
              <button
                type="button"
                onClick={() => setIsQuotaModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleGenerateQuestions()}
                disabled={generatingAll}
                className="px-5 py-2.5 text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-500/25 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {generatingAll
                    ? 'Generating...'
                    : selectedTargetModule !== 'all' && selectedTargetPart !== 'all'
                    ? `Generate ${scopedTotals.total} Questions for Part ${selectedTargetPart}`
                    : selectedTargetModule !== 'all'
                    ? `Generate ${scopedTotals.total} Questions for Module ${selectedTargetModule}`
                    : `Generate ${totals.total} Questions for All Modules`}
                </span>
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
            <span>Back to Weightage</span>
          </button>
        ) : <div />}

        <div className="flex items-center gap-3">
          {approvedCount < 20 && (
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
              Approve at least 20 questions ({approvedCount}/20 approved)
            </span>
          )}

          <button
            type="button"
            onClick={onProceedToPaper}
            disabled={approvedCount < 20}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/25 transition-all disabled:opacity-50"
          >
            <span>Proceed to Question Paper ({approvedCount} Approved)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

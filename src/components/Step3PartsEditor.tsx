'use client';

import React, { useState } from 'react';
import {
  Split,
  Lock,
  ArrowRight,
  ArrowLeft,
  MoveUp,
  MoveDown,
  Edit2,
  Check,
  AlertCircle,
  FileCheck2,
  Plus,
  Trash2,
  ShieldCheck,
  BookOpen,
  UploadCloud,
  FileText,
  Paperclip,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { ModuleDefinition, PartDefinition, PartLabel, getPartLetter } from '@/types';

interface Step3Props {
  courseId: string;
  initialModules: ModuleDefinition[];
  availableCOs?: { code: string; description: string }[];
  onLocked: (savedModules: any) => void;
  onBack?: () => void;
}

export function Step3PartsEditor({
  courseId,
  initialModules,
  availableCOs = [],
  onLocked,
  onBack,
}: Step3Props) {
  const [modules, setModules] = useState<ModuleDefinition[]>(initialModules);
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadingModNotes, setUploadingModNotes] = useState(false);
  const [uploadingPartIdx, setUploadingPartIdx] = useState<number | null>(null);
  const [expandedPartNotes, setExpandedPartNotes] = useState<Record<string, boolean>>({});

  const currentMod = modules[activeModuleIndex];

  const updateModuleTitle = (newTitle: string) => {
    const updated = [...modules];
    updated[activeModuleIndex].title = newTitle;
    setModules(updated);
  };

  const updateModuleCO = (co: string) => {
    const updated = [...modules];
    updated[activeModuleIndex].coMappings = [co];
    setModules(updated);
  };

  const updateModuleNotes = (notes: string) => {
    const updated = [...modules];
    updated[activeModuleIndex].referenceNotes = notes;
    setModules(updated);
  };

  const updatePartNotes = (partIndex: number, notes: string) => {
    const updated = [...modules];
    updated[activeModuleIndex].parts[partIndex].referenceNotes = notes;
    setModules(updated);
  };

  const handleModuleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingModNotes(true);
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

      const existing = currentMod.referenceNotes?.trim() || '';
      const newNotes = existing ? `${existing}\n\n[Uploaded Notes: ${file.name}]:\n${data.text}` : data.text;
      updateModuleNotes(newNotes);
    } catch (err: any) {
      setError(err.message || 'Error extracting file text');
    } finally {
      setUploadingModNotes(false);
      e.target.value = '';
    }
  };

  const handlePartFileUpload = async (partIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPartIdx(partIndex);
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

      const updated = [...modules];
      const part = updated[activeModuleIndex].parts[partIndex];
      const existing = part.referenceNotes?.trim() || '';
      part.referenceNotes = existing ? `${existing}\n\n[Uploaded Notes: ${file.name}]:\n${data.text}` : data.text;
      setModules(updated);
    } catch (err: any) {
      setError(err.message || 'Error extracting file text');
    } finally {
      setUploadingPartIdx(null);
      e.target.value = '';
    }
  };

  const updatePartField = (
    partIndex: number,
    field: 'title' | 'topics',
    value: string
  ) => {
    const updated = [...modules];
    updated[activeModuleIndex].parts[partIndex][field] = value;
    setModules(updated);
  };

  // Add a new part to current module
  const handleAddPart = () => {
    if (!currentMod) return;
    const updated = [...modules];
    const mod = updated[activeModuleIndex];
    const newIdx = mod.parts.length;
    const newLabel = getPartLetter(newIdx);

    mod.parts.push({
      label: newLabel,
      title: `Part ${newLabel}: Advanced Topics & Applications`,
      topics: `Add key syllabus topics and concepts for Part ${newLabel}`,
    });
    setModules(updated);
  };

  // Remove a part from current module
  const handleRemovePart = (partIdx: number) => {
    if (!currentMod) return;
    if (currentMod.parts.length <= 1) {
      setError('Each module must have at least one part.');
      return;
    }
    const updated = [...modules];
    const mod = updated[activeModuleIndex];
    mod.parts.splice(partIdx, 1);
    // Relabel remaining parts A, B, C...
    mod.parts.forEach((p, idx) => {
      p.label = getPartLetter(idx);
    });
    setModules(updated);
  };

  // Move topics between parts
  const moveTopicsToPart = (fromPartIdx: number, toPartIdx: number) => {
    if (fromPartIdx === toPartIdx) return;
    const updated = [...modules];
    const fromPart = updated[activeModuleIndex].parts[fromPartIdx];
    const toPart = updated[activeModuleIndex].parts[toPartIdx];

    // Append topics
    toPart.topics = toPart.topics ? `${toPart.topics}; ${fromPart.topics}` : fromPart.topics;
    fromPart.topics = `Revised topics for Part ${fromPart.label}`;
    setModules(updated);
  };

  const handleSaveAndLock = async () => {
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`/api/courses/${courseId}/modules`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modules }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to lock module structure.');
      }

      onLocked(data.course.modules);
    } catch (err: any) {
      setError(err.message || 'Error locking structure.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Split className="w-5 h-5 text-blue-600" />
              Step 3: Review &amp; Lock Module &amp; Part Structure
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Verify your partitioned parts for each module. You can add or remove parts, edit part titles, shift topics, and verify reference study notes.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveAndLock}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium text-xs sm:text-sm shadow-sm transition-all"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Locking...' : 'Lock Structure & Proceed'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Module Tabs */}
        <div className="flex gap-2 border-b border-slate-200 pb-3 overflow-x-auto scrollbar-none">
          {modules.map((mod, idx) => (
            <button
              key={mod.number}
              type="button"
              onClick={() => setActiveModuleIndex(idx)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all shrink-0 flex items-center gap-2 ${
                activeModuleIndex === idx
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>Module {mod.number}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                activeModuleIndex === idx ? 'bg-blue-700 text-blue-100' : 'bg-slate-200 text-slate-500'
              }`}>
                {mod.parts.length} Parts
              </span>
            </button>
          ))}
        </div>

        {/* Active Module Details */}
        {currentMod && (
          <div className="space-y-6 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Module {currentMod.number} Title
                </label>
                <input
                  type="text"
                  value={currentMod.title}
                  onChange={(e) => updateModuleTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 bg-white border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Mapped Course Outcome (CO)
                </label>
                <select
                  value={currentMod.coMappings?.[0] || 'CO1'}
                  onChange={(e) => updateModuleCO(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-semibold bg-white border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {availableCOs.length > 0 ? (
                    availableCOs.map((co) => (
                      <option key={co.code} value={co.code}>
                        {co.code} - {co.description.slice(0, 35)}...
                      </option>
                    ))
                  ) : (
                    ['CO1', 'CO2', 'CO3', 'CO4', 'CO5'].map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Reference Study Notes for this module */}
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <label className="text-xs font-bold text-emerald-900">
                    Reference Text &amp; Study Notes for Module {currentMod.number}
                  </label>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                    Anti-Out-of-Syllabus
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* File Upload Button for this Module */}
                  <label className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-lg cursor-pointer transition-colors shadow-sm">
                    {uploadingModNotes ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    <span>{uploadingModNotes ? 'Extracting text...' : 'Upload Notes (PDF / Word / TXT)'}</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt"
                      onChange={handleModuleFileUpload}
                      disabled={uploadingModNotes}
                      className="hidden"
                    />
                  </label>

                  {currentMod.referenceNotes && (
                    <button
                      type="button"
                      onClick={() => updateModuleNotes('')}
                      className="text-[11px] text-slate-400 hover:text-red-600 transition-colors"
                      title="Clear reference notes"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <textarea
                rows={3}
                value={currentMod.referenceNotes || ''}
                onChange={(e) => updateModuleNotes(e.target.value)}
                placeholder={`Upload a PDF/Word file or paste specific lecture notes, textbooks, formulas, or slides for Module ${currentMod.number}...`}
                className="w-full p-2.5 text-xs text-slate-800 border border-emerald-200 rounded-lg font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              />

              <div className="flex items-center justify-between text-[11px] text-emerald-700">
                <span>
                  Questions generated for this module will strictly draw from this text to prevent out-of-syllabus content.
                </span>
                {currentMod.referenceNotes && (
                  <span className="font-mono font-medium text-emerald-800">
                    {currentMod.referenceNotes.length.toLocaleString()} characters loaded
                  </span>
                )}
              </div>
            </div>

            {/* Parts Header & Add Part Button */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Parts in Module {currentMod.number} ({currentMod.parts.length} Parts Configured)
                </h4>
                <p className="text-xs text-slate-500">
                  Each part receives dedicated 3-mark and 6-mark questions based on its topics and reference notes.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddPart}
                className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Part ({getPartLetter(currentMod.parts.length)})
              </button>
            </div>

            {/* Dynamic Parts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentMod.parts.map((part, pIdx) => {
                const partKey = `${currentMod.number}_${part.label}`;
                const isNotesOpen = expandedPartNotes[partKey] || !!part.referenceNotes;

                return (
                  <div
                    key={part.label}
                    className="p-4 rounded-xl border-2 border-slate-200 bg-white hover:border-blue-400 transition-colors space-y-3 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                          {part.label}
                        </span>
                        <span className="text-xs font-bold uppercase text-slate-400">
                          Part {part.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Quick Move Dropdown */}
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <span className="text-[10px]">Shift:</span>
                          {currentMod.parts.map((targetPart) => {
                            if (targetPart.label === part.label) return null;
                            const tIdx = currentMod.parts.findIndex((p) => p.label === targetPart.label);
                            return (
                              <button
                                key={targetPart.label}
                                type="button"
                                onClick={() => moveTopicsToPart(pIdx, tIdx)}
                                className="w-5 h-5 rounded bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-slate-600 font-bold flex items-center justify-center transition-colors text-[10px]"
                                title={`Move content to Part ${targetPart.label}`}
                              >
                                {targetPart.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Delete Part Button */}
                        {currentMod.parts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePart(pIdx)}
                            className="p-1 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            title={`Delete Part ${part.label}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Part Title
                      </label>
                      <input
                        type="text"
                        value={part.title}
                        onChange={(e) => updatePartField(pIdx, 'title', e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-medium border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Topics &amp; Syllabus Coverage
                      </label>
                      <textarea
                        rows={3}
                        value={part.topics}
                        onChange={(e) => updatePartField(pIdx, 'topics', e.target.value)}
                        className="w-full p-2.5 text-xs text-slate-700 border rounded-lg font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    {/* Part-Specific Reference Notes & File Upload */}
                    <div className="pt-1 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPartNotes((prev) => ({
                              ...prev,
                              [partKey]: !prev[partKey],
                            }))
                          }
                          className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Part {part.label} Study Notes</span>
                          {part.referenceNotes && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                          )}
                          {isNotesOpen ? (
                            <ChevronUp className="w-3 h-3 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-slate-400" />
                          )}
                        </button>

                        <label className="flex items-center gap-1 text-[10px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">
                          {uploadingPartIdx === pIdx ? (
                            <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                          ) : (
                            <Paperclip className="w-3 h-3" />
                          )}
                          <span>{uploadingPartIdx === pIdx ? 'Extracting...' : 'Attach File'}</span>
                          <input
                            type="file"
                            accept=".pdf,.docx,.txt"
                            onChange={(e) => handlePartFileUpload(pIdx, e)}
                            disabled={uploadingPartIdx === pIdx}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {isNotesOpen && (
                        <div className="space-y-1.5 animate-in fade-in">
                          <textarea
                            rows={2}
                            value={part.referenceNotes || ''}
                            onChange={(e) => updatePartNotes(pIdx, e.target.value)}
                            placeholder={`Paste or attach study notes exclusive to Part ${part.label} (leave empty to inherit Module ${currentMod.number} notes)...`}
                            className="w-full p-2 text-[11px] text-slate-800 bg-emerald-50/20 border border-emerald-200 rounded font-mono focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                          />
                          <p className="text-[10px] text-slate-400">
                            {part.referenceNotes
                              ? `✓ ${part.referenceNotes.length} chars grounded for Part ${part.label}`
                              : `Inherits Module ${currentMod.number} reference notes by default.`}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-white rounded-lg border"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Syllabus</span>
          </button>
        ) : <div />}

        <button
          type="button"
          onClick={handleSaveAndLock}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/25 transition-all disabled:opacity-50"
        >
          <Lock className="w-4 h-4" />
          <span>{loading ? 'Locking Structure...' : 'Lock Structure & Set Weightages'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

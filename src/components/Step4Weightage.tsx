'use client';

import React, { useState } from 'react';
import {
  Sliders,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react';
import { BLOOM_LEVELS } from '@/types';
import { validateWeightageSum, calculateDistributionComparison } from '@/lib/weightage';

interface Step4Props {
  courseId: string;
  initialLevels: {
    id?: string;
    code: string;
    name: string;
    weightage: number;
    description?: string | null;
    verbs?: string | null;
  }[];
  existingQuestions?: { knowledgeLevel: string }[];
  onSaved: (levels: any[]) => void;
  onBack?: () => void;
}

interface LevelItem {
  id?: string;
  code: string;
  name: string;
  weightage: number;
  description?: string;
  verbs?: string;
}

export function Step4Weightage({
  courseId,
  initialLevels,
  existingQuestions = [],
  onSaved,
  onBack,
}: Step4Props) {
  const [levels, setLevels] = useState<LevelItem[]>(
    initialLevels.map((l) => ({
      id: l.id,
      code: l.code,
      name: l.name || BLOOM_LEVELS[l.code]?.name || l.code,
      weightage: Number(l.weightage) || 0,
      description: l.description || BLOOM_LEVELS[l.code]?.description || '',
      verbs: l.verbs || BLOOM_LEVELS[l.code]?.verbs.join(', ') || '',
    }))
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Modals for editing/adding levels
  const [editingLevel, setEditingLevel] = useState<any | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newLevel, setNewLevel] = useState({
    code: '',
    name: '',
    description: '',
    verbs: '',
    weightage: 0,
  });

  const validation = validateWeightageSum(levels);

  const updateWeight = (index: number, val: number) => {
    const updated = [...levels];
    updated[index].weightage = Math.max(0, Math.min(100, Math.round(val)));
    setLevels(updated);
  };

  const handleOpenEdit = (index: number) => {
    setEditingIndex(index);
    setEditingLevel({ ...levels[index] });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLevel || editingIndex === null) return;
    const updated = [...levels];
    updated[editingIndex] = { ...editingLevel };
    setLevels(updated);
    setEditingLevel(null);
    setEditingIndex(null);
  };

  const handleAddLevel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLevel.code.trim() || !newLevel.name.trim()) return;
    setLevels([
      ...levels,
      {
        ...newLevel,
        code: newLevel.code.trim().toUpperCase(),
        weightage: Number(newLevel.weightage) || 0,
      },
    ]);
    setIsAddModalOpen(false);
    setNewLevel({ code: '', name: '', description: '', verbs: '', weightage: 0 });
  };

  const handleDeleteLevel = (index: number) => {
    if (levels.length <= 1) {
      alert('At least one knowledge level must remain.');
      return;
    }
    setLevels(levels.filter((_, i) => i !== index));
  };

  // Quick preset distributions
  const applyEvenSplit = () => {
    const count = levels.length;
    const base = Math.floor(100 / count);
    const rem = 100 - base * count;
    setLevels(
      levels.map((l, i) => ({
        ...l,
        weightage: base + (i < rem ? 1 : 0),
      }))
    );
  };

  const handleSave = async () => {
    setError('');
    if (!validation.isValid) {
      setError(`Weights must sum to exactly 100%. Currently: ${validation.sum}%`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/courses/${courseId}/weightage`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ knowledgeLevels: levels }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to save weightages');
      }

      onSaved(data.knowledgeLevels);
    } catch (err: any) {
      setError(err.message || 'Error saving weightages');
    } finally {
      setLoading(false);
    }
  };

  const distributionComp = calculateDistributionComparison(
    existingQuestions,
    levels.map((l) => ({ code: l.code, weightage: l.weightage }))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-blue-600" />
              Step 4: Knowledge Level Weightage &amp; Definitions (Editable)
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Configure target weightage percentages and customize level definitions. Largest-Remainder rounding guarantees integer counts that sum strictly to 100% in both the Question Bank and Question Paper.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Level
            </button>

            {/* Live Validation Pill */}
            <div
              className={`px-3.5 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${
                validation.isValid
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {validation.isValid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Total: 100%</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>
                    Total: {validation.sum}% ({validation.diff > 0 ? `+${validation.diff}% needed` : `${Math.abs(validation.diff)}% excess`})
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-2 pt-1 pb-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
            Presets:
          </span>
          <button
            type="button"
            onClick={applyEvenSplit}
            className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
          >
            Even Split (100% balanced)
          </button>
        </div>

        {/* Sliders and Level Cards with Edit Option */}
        <div className="space-y-4">
          {levels.map((lvl, index) => {
            const bankCount = Math.round((80 * lvl.weightage) / 100);
            const paperCount = Math.round((20 * lvl.weightage) / 100);

            return (
              <div
                key={lvl.code}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5 hover:border-blue-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-blue-600 text-white">
                      {lvl.code}
                    </span>
                    <span className="font-semibold text-sm text-slate-900">{lvl.name}</span>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(index)}
                      className="p-1 text-slate-400 hover:text-blue-600 rounded transition-colors"
                      title="Edit level details"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {levels.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteLevel(index)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                        title="Delete level"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {lvl.verbs && (
                      <span className="hidden md:inline text-[11px] text-slate-500 font-mono">
                        ({lvl.verbs.split(',').slice(0, 3).join(', ')})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <span className="text-xs text-slate-400">
                      Bank: <strong className="text-slate-700 font-mono">{bankCount}Q</strong> | Paper:{' '}
                      <strong className="text-slate-700 font-mono">{paperCount}Q</strong>
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={lvl.weightage}
                        onChange={(e) => updateWeight(index, Number(e.target.value))}
                        className="w-16 px-2 py-1 border rounded-lg text-sm font-bold text-center font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white"
                      />
                      <span className="text-xs font-bold text-slate-500">%</span>
                    </div>
                  </div>
                </div>

                {/* Slider */}
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={lvl.weightage}
                  onChange={(e) => updateWeight(index, Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none"
                />
              </div>
            );
          })}
        </div>

        {/* Live Visual Distribution Bar Chart */}
        <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              Target vs. Actual Question Distribution
            </h4>
            <span className="text-xs text-slate-400">
              {existingQuestions.length > 0
                ? `${existingQuestions.length} questions in bank`
                : 'Projected distribution across paper'}
            </span>
          </div>

          <div className="space-y-3">
            {distributionComp.map((item) => (
              <div key={item.code} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-700">{item.code}</span>
                  <span className="text-slate-500 font-mono">
                    Target: {item.targetPct}%{' '}
                    {existingQuestions.length > 0 && `| Actual: ${item.actualPct}% (${item.actualCount}Q)`}
                  </span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
                  <div
                    style={{ width: `${Math.min(100, item.targetPct)}%` }}
                    className="bg-blue-500 h-full rounded-full transition-all duration-300"
                  />
                  {existingQuestions.length > 0 && item.actualPct > item.targetPct && (
                    <div
                      style={{ width: `${Math.min(100 - item.targetPct, item.actualPct - item.targetPct)}%` }}
                      className="bg-emerald-400 h-full rounded-r-full"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Knowledge Level Modal */}
      {editingLevel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in"
          >
            <h3 className="text-base font-bold text-slate-900">
              Edit Knowledge Level ({editingLevel.code})
            </h3>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Code</label>
                <input
                  type="text"
                  required
                  value={editingLevel.code}
                  onChange={(e) => setEditingLevel({ ...editingLevel, code: e.target.value.toUpperCase() })}
                  className="w-full px-2.5 py-1.5 border rounded text-xs font-mono font-bold"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={editingLevel.name}
                  onChange={(e) => setEditingLevel({ ...editingLevel, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
              <textarea
                rows={2}
                value={editingLevel.description || ''}
                onChange={(e) => setEditingLevel({ ...editingLevel, description: e.target.value })}
                className="w-full p-2 border rounded text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Bloom&apos;s Action Verbs (comma separated)
              </label>
              <input
                type="text"
                value={editingLevel.verbs || ''}
                onChange={(e) => setEditingLevel({ ...editingLevel, verbs: e.target.value })}
                className="w-full px-2.5 py-1.5 border rounded text-xs font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingLevel(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Level Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleAddLevel}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in"
          >
            <h3 className="text-base font-bold text-slate-900">Add Knowledge Level</h3>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Code</label>
                <input
                  type="text"
                  required
                  placeholder="K7"
                  value={newLevel.code}
                  onChange={(e) => setNewLevel({ ...newLevel, code: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded text-xs font-mono font-bold"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Synthesis"
                  value={newLevel.name}
                  onChange={(e) => setNewLevel({ ...newLevel, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Initial Weight %</label>
              <input
                type="number"
                min="0"
                max="100"
                value={newLevel.weightage}
                onChange={(e) => setNewLevel({ ...newLevel, weightage: Number(e.target.value) })}
                className="w-24 px-2.5 py-1.5 border rounded text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
              <textarea
                rows={2}
                value={newLevel.description}
                onChange={(e) => setNewLevel({ ...newLevel, description: e.target.value })}
                className="w-full p-2 border rounded text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Action Verbs</label>
              <input
                type="text"
                placeholder="Design, Formulate, Synthesize..."
                value={newLevel.verbs}
                onChange={(e) => setNewLevel({ ...newLevel, verbs: e.target.value })}
                className="w-full px-2.5 py-1.5 border rounded text-xs font-mono"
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
                Add Level
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex justify-between items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-white rounded-lg border"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Parts</span>
          </button>
        ) : <div />}

        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3">
          <span className="text-xs text-slate-500 font-medium">
            Next: Configure 3-mark &amp; 6-mark quotas per part
          </span>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || !validation.isValid}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/25 transition-all disabled:opacity-50"
          >
            <span>{loading ? 'Saving...' : 'Save & Proceed to Question Bank'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

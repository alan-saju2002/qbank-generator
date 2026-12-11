'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, ArrowRight, Check, BookOpen, Layers, Edit2, Sparkles } from 'lucide-react';
import { BLOOM_LEVELS } from '@/types';

interface Step1Props {
  initialCourse?: any;
  onSaved?: (course: any) => void;
}

interface CustomKLevel {
  code: string;
  name: string;
  description: string;
  verbs: string;
  isSelected: boolean;
}

export function Step1CourseSetup({ initialCourse, onSaved }: Step1Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState(initialCourse?.name || '');
  const [code, setCode] = useState(initialCourse?.code || '');
  const [semester, setSemester] = useState(initialCourse?.semester || 'Semester V');
  const [examDuration, setExamDuration] = useState(initialCourse?.examDuration || '3 Hours');
  const [maxMarks, setMaxMarks] = useState(initialCourse?.maxMarks || 60);
  const [institutionName, setInstitutionName] = useState(
    initialCourse?.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)'
  );
  const [examTitle, setExamTitle] = useState(
    initialCourse?.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)'
  );

  // Initial Course Outcomes
  const defaultCOs = initialCourse?.courseOutcomes?.length
    ? initialCourse.courseOutcomes
    : [
        { code: 'CO1', description: 'Analyze the asymptotic performance and complexity of algorithms.' },
        { code: 'CO2', description: 'Apply divide-and-conquer and greedy strategies for problem solving.' },
        { code: 'CO3', description: 'Formulate dynamic programming solutions for multi-stage problems.' },
        { code: 'CO4', description: 'Evaluate state-space exploration via backtracking and branch-and-bound.' },
        { code: 'CO5', description: 'Classify computational tractability, NP-completeness, and approximation schemes.' },
      ];
  const [cos, setCos] = useState<{ code: string; description: string }[]>(defaultCOs);

  // Knowledge Levels with full edit capability
  const initialKLevels: CustomKLevel[] = Object.keys(BLOOM_LEVELS).map((code) => {
    const existing = initialCourse?.knowledgeLevels?.find((k: any) => k.code === code);
    const def = BLOOM_LEVELS[code];
    return {
      code,
      name: existing?.name || def.name,
      description: existing?.description || def.description,
      verbs: existing?.verbs || def.verbs.join(', '),
      isSelected: existing ? true : ['K1', 'K2', 'K3', 'K4'].includes(code),
    };
  });

  const [kLevels, setKLevels] = useState<CustomKLevel[]>(initialKLevels);
  const [editingLevel, setEditingLevel] = useState<CustomKLevel | null>(null);
  const [editingLevelIndex, setEditingLevelIndex] = useState<number | null>(null);
  const [isAddLevelModalOpen, setIsAddLevelModalOpen] = useState(false);
  const [newLevel, setNewLevel] = useState<CustomKLevel>({
    code: '',
    name: '',
    description: '',
    verbs: '',
    isSelected: true,
  });

  const toggleKLevel = (index: number) => {
    const selectedCount = kLevels.filter((k) => k.isSelected).length;
    if (kLevels[index].isSelected && selectedCount <= 1) {
      setError('At least one knowledge level must remain selected.');
      return;
    }
    const updated = [...kLevels];
    updated[index].isSelected = !updated[index].isSelected;
    setKLevels(updated);
  };

  const handleOpenEdit = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingLevelIndex(index);
    setEditingLevel({ ...kLevels[index] });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLevel || editingLevelIndex === null) return;
    const updated = [...kLevels];
    updated[editingLevelIndex] = { ...editingLevel };
    setKLevels(updated);
    setEditingLevel(null);
    setEditingLevelIndex(null);
  };

  const handleAddCustomLevel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLevel.code.trim() || !newLevel.name.trim()) return;
    setKLevels([...kLevels, { ...newLevel, code: newLevel.code.trim().toUpperCase(), isSelected: true }]);
    setIsAddLevelModalOpen(false);
    setNewLevel({ code: '', name: '', description: '', verbs: '', isSelected: true });
  };

  const addCO = () => {
    const nextNum = cos.length + 1;
    setCos([...cos, { code: `CO${nextNum}`, description: '' }]);
  };

  const removeCO = (index: number) => {
    if (cos.length <= 1) return;
    setCos(cos.filter((_, i) => i !== index));
  };

  const updateCO = (index: number, field: 'code' | 'description', val: string) => {
    const updated = [...cos];
    updated[index][field] = val;
    setCos(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !code.trim()) {
      setError('Please provide course name and course code.');
      return;
    }

    const selectedLevels = kLevels.filter((k) => k.isSelected);
    if (selectedLevels.length === 0) {
      setError('Please select at least one Knowledge Level.');
      return;
    }

    setLoading(true);

    try {
      // Calculate even split for weightages
      const baseWeight = Math.floor(100 / selectedLevels.length);
      const remainder = 100 - baseWeight * selectedLevels.length;

      const knowledgeLevelsData = selectedLevels.map((kl, idx) => ({
        code: kl.code,
        name: kl.name,
        description: kl.description,
        verbs: kl.verbs,
        weightage: baseWeight + (idx < remainder ? 1 : 0),
      }));

      const payload = {
        name,
        code,
        semester,
        examDuration,
        maxMarks: Number(maxMarks),
        institutionName,
        examTitle,
        courseOutcomes: cos,
        knowledgeLevels: knowledgeLevelsData,
      };

      const url = initialCourse?.id ? `/api/courses/${initialCourse.id}` : '/api/courses';
      const method = initialCourse?.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to save course');
      }

      const savedCourse = data.course;
      if (onSaved) {
        onSaved(savedCourse);
      } else {
        router.push(`/courses/${savedCourse.id}?step=2`);
      }
    } catch (err: any) {
      setError(err.message || 'Error saving course setup');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            Step 1: Course Information &amp; Academic Setup
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Specify course parameters, academic outcomes, and edit Bloom&apos;s Taxonomy knowledge levels to target.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Basic Course Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Course Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Data Science & Machine Learning"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Course Code *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. 24SJMCA201"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Semester
            </label>
            <input
              type="text"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              placeholder="e.g. S3(R,S) MCA"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Exam Duration
            </label>
            <input
              type="text"
              value={examDuration}
              onChange={(e) => setExamDuration(e.target.value)}
              placeholder="e.g. 3 Hours"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Max Marks (Paper)
            </label>
            <input
              type="number"
              min="30"
              max="150"
              value={maxMarks}
              onChange={(e) => setMaxMarks(Number(e.target.value))}
              placeholder="60"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              College / Institution Header
            </label>
            <input
              type="text"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              placeholder="e.g. St. Joseph’s College of Engineering and Technology, Palai (Autonomous)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Exam Scheme &amp; Session Title
            </label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="e.g. End Semester Examination, May 2026 (2024 Scheme)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Course Outcomes (CO) Management */}
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              Course Outcomes (CO)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Define the measurable competency statements for this course. Each module will map to these outcomes.
            </p>
          </div>
          <button
            type="button"
            onClick={addCO}
            className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add CO
          </button>
        </div>

        <div className="space-y-3">
          {cos.map((co, index) => (
            <div key={index} className="flex items-center gap-3">
              <input
                type="text"
                value={co.code}
                onChange={(e) => updateCO(index, 'code', e.target.value)}
                placeholder="CO1"
                className="w-20 px-3 py-2 border rounded-lg text-sm font-semibold font-mono text-center focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              <input
                type="text"
                value={co.description}
                onChange={(e) => updateCO(index, 'description', e.target.value)}
                placeholder="Outcome description..."
                className="flex-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
              {cos.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeCO(index)}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="Remove CO"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Knowledge Levels Management & Editing */}
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              Knowledge Levels &amp; Bloom&apos;s Taxonomy (Editable)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any level to toggle inclusion. Use the edit button to customize the level name, description, or action verbs.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAddLevelModalOpen(true)}
            className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            + Add Custom Level
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {kLevels.map((lvl, index) => {
            const isSelected = lvl.isSelected;

            return (
              <div
                key={lvl.code}
                onClick={() => toggleKLevel(index)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all relative group ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white opacity-70'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${
                      isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {lvl.code}
                    </span>
                    <span className="font-semibold text-sm text-slate-900">{lvl.name}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleOpenEdit(index, e)}
                      className="p-1 text-slate-400 hover:text-blue-600 hover:bg-white rounded transition-colors"
                      title="Edit this Knowledge Level"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                      isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500 mb-2 line-clamp-2">{lvl.description}</p>
                <div className="flex flex-wrap gap-1">
                  {lvl.verbs.split(',').slice(0, 4).map((verb) => (
                    <span key={verb.trim()} className="text-[10px] bg-white border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                      {verb.trim()}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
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
                value={editingLevel.description}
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
                value={editingLevel.verbs}
                onChange={(e) => setEditingLevel({ ...editingLevel, verbs: e.target.value })}
                placeholder="Define, List, State, Explain..."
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
                Save Knowledge Level
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Custom Knowledge Level Modal */}
      {isAddLevelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleAddCustomLevel}
            className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in"
          >
            <h3 className="text-base font-bold text-slate-900">Add Custom Knowledge Level</h3>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Code</label>
                <input
                  type="text"
                  required
                  placeholder="K7 / L1"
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
                  placeholder="e.g. Synthesis / Problem Solving"
                  value={newLevel.name}
                  onChange={(e) => setNewLevel({ ...newLevel, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
              <textarea
                rows={2}
                placeholder="Description of cognitive demand..."
                value={newLevel.description}
                onChange={(e) => setNewLevel({ ...newLevel, description: e.target.value })}
                className="w-full p-2 border rounded text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Action Verbs (comma separated)
              </label>
              <input
                type="text"
                placeholder="Design, Synthesize, Integrate, Formulate..."
                value={newLevel.verbs}
                onChange={(e) => setNewLevel({ ...newLevel, verbs: e.target.value })}
                className="w-full px-2.5 py-1.5 border rounded text-xs font-mono"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddLevelModalOpen(false)}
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

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-md shadow-blue-500/25 transition-all disabled:opacity-50"
        >
          <span>{loading ? 'Saving Setup...' : 'Save & Proceed to Syllabus Upload'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Plus,
  Sparkles,
  Layers,
  FileCheck2,
  FileSpreadsheet,
  Download,
  Trash2,
  ArrowRight,
  RefreshCw,
  GraduationCap,
  Award,
  CheckCircle,
} from 'lucide-react';

export default function DashboardPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/courses');
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setCourses(data.courses || []);
    } catch (err: any) {
      setError(err.message || 'Error fetching courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleDeleteCourse = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this course and all its question bank data?')) return;

    try {
      const res = await fetch(`/api/courses/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setCourses(courses.filter((c) => c.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const totalQuestions = courses.reduce((sum, c) => sum + (c._count?.questions || 0), 0);
  const totalPapers = courses.reduce((sum, c) => sum + (c._count?.questionPapers || 0), 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Curriculum &amp; Examination Engine</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Academic Question Bank &amp; Paper Generator
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            Construct structured 80-question course banks and university-compliant examination papers from syllabus documents. Enforces rigorous <strong>Bloom&apos;s Taxonomy weightages</strong> and the <strong>Complementary Part-Coverage Rule</strong> across all 5 modules.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/courses/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Course</span>
            </Link>

            {courses.length > 0 && (
              <Link
                href={`/courses/${courses[0].id}?step=5`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold rounded-xl transition-all"
              >
                <BookOpen className="w-4 h-4" />
                <span>Explore Demo Course</span>
              </Link>
            )}
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Active Courses
            </span>
            <span className="text-2xl font-black text-slate-900 font-mono">
              {courses.length}
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Questions in Database
            </span>
            <span className="text-2xl font-black text-slate-900 font-mono">
              {totalQuestions}
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Generated Question Papers
            </span>
            <span className="text-2xl font-black text-slate-900 font-mono">
              {totalPapers}
            </span>
          </div>
        </div>
      </div>

      {/* Course Cards Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Saved Courses</h2>
            <p className="text-xs text-slate-500">
              Select a course to continue syllabus setup, review the question bank, or generate examination sets.
            </p>
          </div>

          <Link
            href="/courses/new"
            className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Course</span>
          </Link>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
            <span className="text-xs font-medium">Loading saved courses...</span>
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed p-8 space-y-3">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No courses created yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Get started by creating your first course or importing a syllabus.
            </p>
            <Link
              href="/courses/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Course
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((course) => {
              const qCount = course._count?.questions || 0;
              const pCount = course._count?.questionPapers || 0;
              const mCount = course._count?.modules || 0;

              return (
                <div
                  key={course.id}
                  className="bg-white rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded text-xs font-bold font-mono bg-blue-50 text-blue-700 border border-blue-200">
                        {course.code}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteCourse(course.id, e)}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete Course"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <h3 className="font-bold text-base text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {course.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {course.semester} • Max Marks: {course.maxMarks}
                      </p>
                    </div>

                    {/* Stats pills */}
                    <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                      <div className="p-2 bg-slate-50 rounded-lg">
                        <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                          Modules
                        </span>
                        <strong className="text-slate-800 font-mono text-xs">
                          {mCount} / 5
                        </strong>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-lg">
                        <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                          Questions
                        </span>
                        <strong className="text-slate-800 font-mono text-xs">
                          {qCount} / 80
                        </strong>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-lg">
                        <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                          Papers
                        </span>
                        <strong className="text-slate-800 font-mono text-xs">
                          {pCount}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3 border-t flex items-center justify-between">
                    <Link
                      href={`/courses/${course.id}?step=${mCount === 5 ? (qCount > 0 ? 5 : 4) : 2}`}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                    >
                      <span>Open Course Stepper</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {qCount > 0 && (
                      <Link
                        href={`/courses/${course.id}?step=7`}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Feature Architecture Callout */}
      <div className="bg-white rounded-xl p-6 border shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-600" />
          Core Academic Integrity Features Built-In
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border space-y-1.5">
            <strong className="text-slate-900 text-sm block">1. Largest-Remainder Rounding</strong>
            <p className="text-slate-600">
              Guarantees that target knowledge level percentages always round to exact integer question counts that total 100% and 80 questions (in the bank) or 20 questions (in the paper).
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border space-y-1.5">
            <strong className="text-slate-900 text-sm block">2. Complementary Part-Coverage</strong>
            <p className="text-slate-600">
              Each module has parts A, B, C, D. If 3-mark questions come from {'{A, C}'}, 6-mark questions strictly come from {'{B, D}'}. All 4 parts are covered in every paper.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border space-y-1.5">
            <strong className="text-slate-900 text-sm block">3. Multi-Set Diversity &amp; Swap</strong>
            <p className="text-slate-600">
              Generates non-overlapping exam sets (Set A, Set B, ...) and allows single-question swaps while validating that the complementary rule still holds.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}


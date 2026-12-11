'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { Stepper } from '@/components/Stepper';
import { Step1CourseSetup } from '@/components/Step1CourseSetup';
import { Step2SyllabusUpload } from '@/components/Step2SyllabusUpload';
import { Step3PartsEditor } from '@/components/Step3PartsEditor';
import { Step4Weightage } from '@/components/Step4Weightage';
import { Step5QuestionBank } from '@/components/Step5QuestionBank';
import { Step6QuestionPaper } from '@/components/Step6QuestionPaper';
import { Step7Export } from '@/components/Step7Export';
import { ModuleDefinition, PaperGenerationResult, QuestionItem } from '@/types';
import { BookOpen, GraduationCap, RefreshCw } from 'lucide-react';

export default function CourseDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const courseId = params?.id as string;

  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const initialStep = searchParams?.get('step') ? Number(searchParams.get('step')) : 1;
  const [currentStep, setCurrentStep] = useState<number>(initialStep);

  // In-flight parsed modules from Step 2 before being locked in Step 3
  const [inFlightModules, setInFlightModules] = useState<ModuleDefinition[] | null>(null);
  const [currentPaperId, setCurrentPaperId] = useState<string | null>(null);

  const fetchCourse = async () => {
    try {
      const res = await fetch(`/api/courses/${courseId}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setCourse(data.course);

      // If papers exist, record the latest paper ID
      if (data.course.questionPapers?.length > 0) {
        setCurrentPaperId(data.course.questionPapers[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Error loading course');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) {
      fetchCourse();
    }
  }, [courseId]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-medium">Loading course data...</p>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="py-12 max-w-lg mx-auto text-center space-y-4">
        <div className="p-4 bg-red-50 text-red-700 rounded-xl border border-red-200 text-sm">
          {error || 'Course not found.'}
        </div>
        <button
          onClick={() => router.push('/')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // Calculate unlocked steps
  const hasModules = course.modules && course.modules.length > 0;
  const hasWeightages = course.knowledgeLevels && course.knowledgeLevels.length > 0;
  const hasQuestions = course.questions && course.questions.length > 0;
  const hasPapers = course.questionPapers && course.questionPapers.length > 0;

  let maxUnlocked = 2; // Setup and Syllabus are always unlocked for existing course
  if (hasModules || inFlightModules) maxUnlocked = 3;
  if (hasModules) maxUnlocked = 4;
  if (hasModules && hasWeightages) maxUnlocked = 5;
  if (hasQuestions) maxUnlocked = 6;
  if (hasPapers || hasQuestions) maxUnlocked = 7;

  // Handlers for step progression
  const handleSyllabusParsed = (parsedModules: ModuleDefinition[]) => {
    setInFlightModules(parsedModules);
    setCurrentStep(3);
  };

  const handleModulesLocked = (savedModules: any) => {
    fetchCourse();
    setCurrentStep(4);
  };

  const handleWeightageSaved = (updatedLevels: any[]) => {
    fetchCourse();
    setCurrentStep(5);
  };

  const handlePaperGenerated = (result: PaperGenerationResult, paperId: string) => {
    setCurrentPaperId(paperId);
    fetchCourse();
  };

  const notesDelimiter = '\n\n--- REFERENCE STUDY NOTES ---\n';
  const partNotesDelimiter = '\n\n--- PART NOTES ---\n';

  // Build module definitions for Step 3 and Step 5
  const modulesForEditor: ModuleDefinition[] = inFlightModules || (course.modules?.map((m: any) => {
    let cleanSyllabus = m.syllabusText || '';
    let refNotes = '';
    if (cleanSyllabus.includes(notesDelimiter)) {
      const parts = cleanSyllabus.split(notesDelimiter);
      cleanSyllabus = parts[0];
      refNotes = parts[1] || '';
    }
    return {
      id: m.id,
      number: m.number,
      title: m.title,
      syllabusText: cleanSyllabus,
      referenceNotes: refNotes,
      coMappings: m.coMappings ? m.coMappings.split(',').map((s: string) => s.trim()) : [],
      parts: m.parts.map((p: any) => {
        let pTopics = p.topics || '';
        let pNotes = '';
        if (pTopics.includes(partNotesDelimiter)) {
          const split = pTopics.split(partNotesDelimiter);
          pTopics = split[0];
          pNotes = split[1] || '';
        }
        return {
          id: p.id,
          label: p.label,
          title: p.title,
          topics: pTopics,
          referenceNotes: pNotes,
        };
      }),
    };
  }) || []);

  const formattedQuestions: QuestionItem[] = course.questions?.map((q: any) => ({
    id: q.id,
    courseId: q.courseId,
    moduleId: q.moduleId,
    moduleNumber: q.module?.number || 1,
    partLabel: q.partLabel,
    text: q.text,
    marks: q.marks,
    co: q.co,
    knowledgeLevel: q.knowledgeLevel,
    status: q.status,
    source: q.source,
    answerOutline: q.answerOutline,
  })) || [];

  return (
    <div className="space-y-6">
      {/* Course Header Banner */}
      <div className="bg-white rounded-xl p-5 border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-blue-100 text-blue-800">
              {course.code}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              {course.semester} • Max Marks: {course.maxMarks} • Duration: {course.examDuration}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {course.name}
          </h1>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto text-xs text-slate-600 font-medium">
          <span className="px-2.5 py-1 bg-slate-100 rounded-lg">
            {course.modules?.length || 0} Modules
          </span>
          <span className="px-2.5 py-1 bg-slate-100 rounded-lg">
            {course.questions?.length || 0} Questions
          </span>
          <span className="px-2.5 py-1 bg-slate-100 rounded-lg">
            {course.questionPapers?.length || 0} Papers
          </span>
        </div>
      </div>

      {/* Stepper Navigation */}
      <Stepper
        currentStep={currentStep}
        onSelectStep={(s) => setCurrentStep(s)}
        maxUnlockedStep={maxUnlocked}
      />

      {/* Step Views */}
      {currentStep === 1 && (
        <Step1CourseSetup
          initialCourse={course}
          onSaved={(updated) => {
            setCourse(updated);
            setCurrentStep(2);
          }}
        />
      )}

      {currentStep === 2 && (
        <Step2SyllabusUpload
          courseId={course.id}
          courseName={course.name}
          onParsed={handleSyllabusParsed}
          onBack={() => setCurrentStep(1)}
        />
      )}

      {currentStep === 3 && (
        <Step3PartsEditor
          courseId={course.id}
          initialModules={modulesForEditor}
          availableCOs={course.courseOutcomes}
          onLocked={handleModulesLocked}
          onBack={() => setCurrentStep(2)}
        />
      )}

      {currentStep === 4 && (
        <Step4Weightage
          courseId={course.id}
          initialLevels={course.knowledgeLevels}
          existingQuestions={course.questions}
          onSaved={handleWeightageSaved}
          onBack={() => setCurrentStep(3)}
        />
      )}

      {currentStep === 5 && (
        <Step5QuestionBank
          courseId={course.id}
          initialQuestions={formattedQuestions}
          modules={modulesForEditor as any}
          kLevels={course.knowledgeLevels || []}
          cos={course.courseOutcomes || []}
          onRefreshCourse={fetchCourse}
          onProceedToPaper={() => setCurrentStep(6)}
          onBack={() => setCurrentStep(4)}
        />
      )}

      {currentStep === 6 && (
        <Step6QuestionPaper
          courseId={course.id}
          course={course}
          onPaperGenerated={handlePaperGenerated}
          onProceedToExport={() => setCurrentStep(7)}
          onBack={() => setCurrentStep(5)}
        />
      )}

      {currentStep === 7 && (
        <Step7Export
          courseId={course.id}
          course={course}
          currentPaperId={currentPaperId}
          onBack={() => setCurrentStep(6)}
        />
      )}
    </div>
  );
}


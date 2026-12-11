import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateQuestionPaper, PaperGenerationError } from '@/lib/paperGenerator';
import { KnowledgeLevelCode, PartLabel, QuestionItem, PaperConfig } from '@/types';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const body = await req.json().catch(() => ({}));
    const { setName = 'Set A', manualPairings, config = {} } = body;

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        knowledgeLevels: { orderBy: { code: 'asc' } },
        courseOutcomes: true,
        modules: {
          orderBy: { number: 'asc' },
          include: { parts: { orderBy: { order: 'asc' } } },
        },
        questions: {
          include: { module: { select: { number: true, title: true } } },
        },
        questionPapers: true,
      },
    });

    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found' }, { status: 404 });
    }

    if (course.modules.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Course must have modules configured before generating question paper.' },
        { status: 400 }
      );
    }

    const kLevels = course.knowledgeLevels.map((kl) => ({
      code: kl.code as KnowledgeLevelCode,
      weightage: kl.weightage,
    }));

    if (kLevels.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Knowledge level weightages must be configured.' },
        { status: 400 }
      );
    }

    // Collect question IDs already used in previous sets of this course for diversity
    const usedQuestionIds = new Set<string>();
    for (const p of course.questionPapers) {
      try {
        const ids: string[] = JSON.parse(p.selectedQuestionIds);
        ids.forEach((id) => usedQuestionIds.add(id));
      } catch (e) {
        // ignore parse error
      }
    }

    const questionItems: QuestionItem[] = course.questions.map((q) => ({
      id: q.id,
      courseId: q.courseId,
      moduleId: q.moduleId,
      moduleNumber: q.module.number,
      partLabel: q.partLabel as PartLabel,
      text: q.text,
      marks: q.marks,
      co: q.co,
      knowledgeLevel: q.knowledgeLevel,
      status: q.status as 'draft' | 'approved',
      source: q.source as 'AI' | 'manual',
      answerOutline: q.answerOutline,
    }));

    const resolvedConfig: Partial<PaperConfig> = {
      institutionName: config.institutionName || course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)',
      examTitle: config.examTitle || course.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)',
      examDuration: config.examDuration || course.examDuration || '3 Hours',
      partAQuestionsPerModule: Number(config.partAQuestionsPerModule) || 2,
      partAMarksPerQuestion: Number(config.partAMarksPerQuestion) || 3,
      partBQuestionsPerModule: Number(config.partBQuestionsPerModule) || 2,
      partBMarksPerQuestion: Number(config.partBMarksPerQuestion) || 6,
      partBChoiceMode: config.partBChoiceMode || 'OR',
      partAInstructions: config.partAInstructions,
      partBInstructions: config.partBInstructions,
      maxMarks: config.maxMarks,
    };

    const paperResult = generateQuestionPaper({
      setName,
      courseId,
      questions: questionItems,
      kLevels,
      manualPairings,
      usedQuestionIds,
      config: resolvedConfig,
    });

    // Save paper to DB
    const selectedIds = paperResult.allQuestions.map((q) => q.id);
    const pairingsRecord: Record<number, any> = {};
    for (const mod of paperResult.modules) {
      pairingsRecord[mod.moduleNumber] = mod.pairing;
    }

    const savedPaper = await prisma.questionPaper.create({
      data: {
        courseId,
        setName,
        selectedQuestionIds: JSON.stringify(selectedIds),
        partPairings: JSON.stringify(pairingsRecord),
        paperConfig: JSON.stringify(paperResult.config),
      },
    });

    return NextResponse.json({
      success: true,
      paperId: savedPaper.id,
      paperResult,
    });
  } catch (err: any) {
    console.error('Error generating paper:', err);
    if (err instanceof PaperGenerationError) {
      return NextResponse.json(
        {
          success: false,
          error: err.message,
          moduleNumber: err.moduleNumber,
          partLabel: err.partLabel,
          marks: err.marks,
        },
        { status: 422 }
      );
    }
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

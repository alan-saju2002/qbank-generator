import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSwapCandidates, swapQuestionInPaper } from '@/lib/paperGenerator';
import { KnowledgeLevelCode, PartLabel, QuestionItem } from '@/types';

export async function GET(
  req: Request,
  { params }: { params: { id: string; paperId: string } }
) {
  try {
    const { id: courseId, paperId } = params;
    const { searchParams } = new URL(req.url);
    const questionId = searchParams.get('questionId');

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        questions: {
          include: { module: { select: { number: true, title: true } } },
        },
      },
    });

    const paper = await prisma.questionPaper.findUnique({
      where: { id: paperId },
    });

    if (!course || !paper) {
      return NextResponse.json({ success: false, error: 'Course or paper not found' }, { status: 404 });
    }

    const allQuestions: QuestionItem[] = course.questions.map((q) => ({
      id: q.id,
      courseId: q.courseId,
      moduleId: q.moduleId,
      moduleNumber: q.module.number,
      partLabel: q.partLabel as PartLabel,
      text: q.text,
      marks: q.marks as 3 | 6,
      co: q.co,
      knowledgeLevel: q.knowledgeLevel as KnowledgeLevelCode,
      status: q.status as 'draft' | 'approved',
      source: q.source as 'AI' | 'manual',
      answerOutline: q.answerOutline,
    }));

    const selectedIds: string[] = JSON.parse(paper.selectedQuestionIds || '[]');
    const currentPaperQuestions = allQuestions.filter((q) => selectedIds.includes(q.id));

    if (!questionId) {
      return NextResponse.json({
        success: true,
        selectedQuestions: currentPaperQuestions,
      });
    }

    const questionToSwap = currentPaperQuestions.find((q) => q.id === questionId);
    if (!questionToSwap) {
      return NextResponse.json({ success: false, error: 'Question not found in paper' }, { status: 404 });
    }

    const candidates = getSwapCandidates(currentPaperQuestions, questionToSwap, allQuestions);

    return NextResponse.json({
      success: true,
      questionToSwap,
      candidates,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string; paperId: string } }
) {
  try {
    const { id: courseId, paperId } = params;
    const body = await req.json();
    const { oldQuestionId, newQuestionId } = body;

    const paper = await prisma.questionPaper.findUnique({
      where: { id: paperId },
    });

    if (!paper) {
      return NextResponse.json({ success: false, error: 'Paper not found' }, { status: 404 });
    }

    const selectedIds: string[] = JSON.parse(paper.selectedQuestionIds || '[]');
    if (!selectedIds.includes(oldQuestionId)) {
      return NextResponse.json({ success: false, error: 'Old question is not in this paper.' }, { status: 400 });
    }

    // Replace old question id with new question id
    const newSelectedIds = selectedIds.map((id) => (id === oldQuestionId ? newQuestionId : id));

    const updated = await prisma.questionPaper.update({
      where: { id: paperId },
      data: {
        selectedQuestionIds: JSON.stringify(newSelectedIds),
      },
    });

    return NextResponse.json({ success: true, paper: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


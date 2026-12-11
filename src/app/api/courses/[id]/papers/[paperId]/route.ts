import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string; paperId: string } }
) {
  try {
    const { id: courseId, paperId } = params;

    const paper = await prisma.questionPaper.findUnique({
      where: { id: paperId },
      include: {
        course: {
          include: {
            questions: {
              include: { module: { select: { number: true, title: true } } },
            },
          },
        },
      },
    });

    if (!paper) {
      return NextResponse.json({ success: false, error: 'Paper not found' }, { status: 404 });
    }

    const selectedIds: string[] = JSON.parse(paper.selectedQuestionIds || '[]');
    const config = paper.paperConfig ? JSON.parse(paper.paperConfig) : null;
    const pairings = paper.partPairings ? JSON.parse(paper.partPairings) : null;

    const selectedQuestions = paper.course.questions.filter((q) => selectedIds.includes(q.id));

    return NextResponse.json({
      success: true,
      paper: {
        ...paper,
        selectedIds,
        config,
        pairings,
        selectedQuestions,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string; paperId: string } }
) {
  try {
    const { paperId } = params;
    const body = await req.json();
    const { selectedQuestionIds, paperConfig, setName } = body;

    const updated = await prisma.questionPaper.update({
      where: { id: paperId },
      data: {
        selectedQuestionIds: selectedQuestionIds ? JSON.stringify(selectedQuestionIds) : undefined,
        paperConfig: paperConfig ? JSON.stringify(paperConfig) : undefined,
        setName: setName || undefined,
      },
    });

    return NextResponse.json({ success: true, paper: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string; paperId: string } }
) {
  try {
    const { paperId } = params;
    await prisma.questionPaper.delete({
      where: { id: paperId },
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


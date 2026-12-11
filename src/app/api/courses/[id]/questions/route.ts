import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const { searchParams } = new URL(req.url);

    const moduleId = searchParams.get('moduleId') || undefined;
    const partLabel = searchParams.get('partLabel') || undefined;
    const marks = searchParams.get('marks') ? Number(searchParams.get('marks')) : undefined;
    const status = searchParams.get('status') || undefined;
    const co = searchParams.get('co') || undefined;
    const knowledgeLevel = searchParams.get('knowledgeLevel') || undefined;

    const questions = await prisma.question.findMany({
      where: {
        courseId,
        moduleId,
        partLabel,
        marks,
        status,
        co,
        knowledgeLevel,
      },
      include: {
        module: { select: { number: true, title: true } },
      },
      orderBy: [{ module: { number: 'asc' } }, { partLabel: 'asc' }, { marks: 'asc' }],
    });

    return NextResponse.json({ success: true, questions });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const body = await req.json();
    const {
      moduleId,
      partLabel,
      text,
      marks,
      co,
      knowledgeLevel,
      status = 'approved',
      source = 'manual',
      answerOutline,
    } = body;

    if (!moduleId || !partLabel || !text || !marks || !co || !knowledgeLevel) {
      return NextResponse.json(
        { success: false, error: 'Missing required question fields.' },
        { status: 400 }
      );
    }

    // Find partId
    const part = await prisma.part.findFirst({
      where: { moduleId, label: partLabel },
    });

    const question = await prisma.question.create({
      data: {
        courseId,
        moduleId,
        partId: part?.id,
        partLabel,
        text,
        marks: Number(marks),
        co,
        knowledgeLevel,
        status,
        source,
        answerOutline,
      },
      include: {
        module: { select: { number: true, title: true } },
      },
    });

    return NextResponse.json({ success: true, question });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const body = await req.json();

    // Support bulk approve action
    if (body.action === 'bulk-approve') {
      const updated = await prisma.question.updateMany({
        where: { courseId },
        data: { status: 'approved' },
      });
      return NextResponse.json({ success: true, count: updated.count });
    }

    // Update single question
    const { id, text, marks, co, knowledgeLevel, status, answerOutline } = body;
    if (!id) {
      return NextResponse.json({ success: false, error: 'Question ID required' }, { status: 400 });
    }

    const updated = await prisma.question.update({
      where: { id },
      data: {
        text,
        marks: marks ? Number(marks) : undefined,
        co,
        knowledgeLevel,
        status,
        answerOutline,
      },
      include: {
        module: { select: { number: true, title: true } },
      },
    });

    return NextResponse.json({ success: true, question: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(req.url);
    const questionId = searchParams.get('id');

    if (!questionId) {
      return NextResponse.json({ success: false, error: 'Question ID required' }, { status: 400 });
    }

    await prisma.question.delete({
      where: { id: questionId },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


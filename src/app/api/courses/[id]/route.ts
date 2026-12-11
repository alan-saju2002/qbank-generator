import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const course = await prisma.course.findUnique({
      where: { id: params.id },
      include: {
        courseOutcomes: { orderBy: { code: 'asc' } },
        knowledgeLevels: { orderBy: { code: 'asc' } },
        modules: {
          orderBy: { number: 'asc' },
          include: {
            parts: { orderBy: { order: 'asc' } },
          },
        },
        questions: {
          orderBy: [{ module: { number: 'asc' } }, { partLabel: 'asc' }, { marks: 'asc' }],
          include: {
            module: { select: { number: true, title: true } },
          },
        },
        questionPapers: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, course });
  } catch (err: any) {
    console.error('Error fetching course:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await req.json();
    const { name, code, semester, examDuration, maxMarks } = body;

    const updated = await prisma.course.update({
      where: { id: params.id },
      data: {
        name,
        code,
        semester,
        examDuration,
        maxMarks: Number(maxMarks),
      },
    });

    return NextResponse.json({ success: true, course: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.course.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


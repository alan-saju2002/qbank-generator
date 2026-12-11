import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const courses = await prisma.course.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: {
            modules: true,
            questions: true,
            questionPapers: true,
          },
        },
        knowledgeLevels: true,
        courseOutcomes: true,
      },
    });

    return NextResponse.json({ success: true, courses });
  } catch (err: any) {
    console.error('Error fetching courses:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      code,
      semester,
      examDuration = '3 Hours',
      maxMarks = 100,
      courseOutcomes = [],
      knowledgeLevels = [],
    } = body;

    if (!name || !code) {
      return NextResponse.json(
        { success: false, error: 'Course name and code are required.' },
        { status: 400 }
      );
    }

    const course = await prisma.course.create({
      data: {
        name,
        code,
        semester: semester || 'Semester 1',
        examDuration,
        maxMarks: Number(maxMarks) || 100,
        courseOutcomes: {
          create: courseOutcomes.map((co: any, index: number) => ({
            code: co.code || `CO${index + 1}`,
            description: co.description || `Course Outcome ${index + 1}`,
          })),
        },
        knowledgeLevels: {
          create: knowledgeLevels.map((kl: any) => ({
            code: kl.code,
            name: kl.name,
            weightage: Number(kl.weightage) || 0,
          })),
        },
      },
      include: {
        courseOutcomes: true,
        knowledgeLevels: true,
      },
    });

    return NextResponse.json({ success: true, course });
  } catch (err: any) {
    console.error('Error creating course:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


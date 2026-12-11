import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { BLOOM_LEVELS } from '@/types';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const levels = await prisma.knowledgeLevel.findMany({
      where: { courseId },
      orderBy: { code: 'asc' },
    });
    return NextResponse.json({ success: true, knowledgeLevels: levels });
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
    const { code, name, weightage = 0, description, verbs } = body;

    if (!code || !name) {
      return NextResponse.json(
        { success: false, error: 'Code and Name are required.' },
        { status: 400 }
      );
    }

    const defaultBloom = BLOOM_LEVELS[code.toUpperCase()];
    const verbsString = verbs
      ? Array.isArray(verbs) ? verbs.join(', ') : verbs
      : defaultBloom?.verbs.join(', ') || '';

    const created = await prisma.knowledgeLevel.create({
      data: {
        courseId,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        weightage: Number(weightage) || 0,
        description: description || defaultBloom?.description || '',
        verbs: verbsString,
      },
    });

    return NextResponse.json({ success: true, knowledgeLevel: created });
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
    const { id, code, name, weightage, description, verbs } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Level ID is required' }, { status: 400 });
    }

    const verbsString = verbs !== undefined
      ? Array.isArray(verbs) ? verbs.join(', ') : verbs
      : undefined;

    const updated = await prisma.knowledgeLevel.update({
      where: { id },
      data: {
        code: code ? code.trim().toUpperCase() : undefined,
        name: name ? name.trim() : undefined,
        weightage: weightage !== undefined ? Number(weightage) : undefined,
        description: description !== undefined ? description : undefined,
        verbs: verbsString,
      },
    });

    return NextResponse.json({ success: true, knowledgeLevel: updated });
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
    const levelId = searchParams.get('id');

    if (!levelId) {
      return NextResponse.json({ success: false, error: 'Level ID is required' }, { status: 400 });
    }

    await prisma.knowledgeLevel.delete({
      where: { id: levelId },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateWeightageSum } from '@/lib/weightage';

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const body = await req.json();
    const { knowledgeLevels } = body; // Array of { code, name, weightage }

    if (!Array.isArray(knowledgeLevels) || knowledgeLevels.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one knowledge level is required.' },
        { status: 400 }
      );
    }

    const validation = validateWeightageSum(knowledgeLevels);
    if (!validation.isValid) {
      return NextResponse.json(
        {
          success: false,
          error: `Knowledge level weightages must total 100%. Current sum: ${validation.sum}% (Difference: ${validation.diff}%).`,
        },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.knowledgeLevel.deleteMany({
        where: { courseId },
      });

      for (const kl of knowledgeLevels) {
        await tx.knowledgeLevel.create({
          data: {
            courseId,
            code: kl.code,
            name: kl.name,
            weightage: Number(kl.weightage),
          },
        });
      }
    });

    const updatedLevels = await prisma.knowledgeLevel.findMany({
      where: { courseId },
      orderBy: { code: 'asc' },
    });

    return NextResponse.json({ success: true, knowledgeLevels: updatedLevels });
  } catch (err: any) {
    console.error('Error saving weightages:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


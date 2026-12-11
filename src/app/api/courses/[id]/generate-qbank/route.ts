import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generatePartQuestionsWithGemini } from '@/lib/gemini';
import { distributeByLargestRemainder } from '@/lib/weightage';
import { KnowledgeLevelCode, PartLabel } from '@/types';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const body = await req.json().catch(() => ({}));
    const {
      targetModuleNumber,
      targetPartLabel,
      customApiKey,
      referenceNotes,
      threeMarksPerPart = 2,
      sixMarksPerPart = 2,
      customPartQuotas,
    } = body;

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        knowledgeLevels: { orderBy: { code: 'asc' } },
        courseOutcomes: true,
        modules: {
          orderBy: { number: 'asc' },
          include: {
            parts: { orderBy: { order: 'asc' } },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found' }, { status: 404 });
    }

    if (course.modules.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Course has no saved modules. Please complete syllabus setup first.' },
        { status: 400 }
      );
    }

    const kLevels = course.knowledgeLevels.map((kl) => ({
      code: kl.code as KnowledgeLevelCode,
      name: kl.name,
      weightage: kl.weightage,
    }));

    if (kLevels.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Course has no knowledge levels configured.' },
        { status: 400 }
      );
    }

    // Determine target modules to generate
    const modulesToProcess = targetModuleNumber
      ? course.modules.filter((m) => m.number === Number(targetModuleNumber))
      : course.modules;

    const defaultThreeMarks = Math.max(1, Math.min(10, Number(threeMarksPerPart) || 2));
    const defaultSixMarks = Math.max(1, Math.min(10, Number(sixMarksPerPart) || 2));

    // Calculate dynamic total question quotas across all parts
    let totalThreeMarkNeeded = 0;
    let totalSixMarkNeeded = 0;

    for (const mod of modulesToProcess) {
      const partsToProcess = targetPartLabel
        ? mod.parts.filter((p) => p.label === targetPartLabel)
        : mod.parts;
      for (const part of partsToProcess) {
        const partKey = `${mod.number}_${part.label}`;
        const quota = customPartQuotas?.[partKey];
        const count3 = quota?.threeMarks ? Math.max(1, Math.min(10, Number(quota.threeMarks))) : defaultThreeMarks;
        const count6 = quota?.sixMarks ? Math.max(1, Math.min(10, Number(quota.sixMarks))) : defaultSixMarks;
        totalThreeMarkNeeded += count3;
        totalSixMarkNeeded += count6;
      }
    }

    totalThreeMarkNeeded = Math.max(1, totalThreeMarkNeeded);
    totalSixMarkNeeded = Math.max(1, totalSixMarkNeeded);

    // Pre-allocate K-levels using Largest Remainder Method
    const threeMarkQuota = distributeByLargestRemainder(kLevels, totalThreeMarkNeeded);
    const sixMarkQuota = distributeByLargestRemainder(kLevels, totalSixMarkNeeded);

    // Build pools of K-levels for 3-mark and 6-mark questions
    const threeMarkPool: KnowledgeLevelCode[] = [];
    threeMarkQuota.forEach((count, lvl) => {
      for (let i = 0; i < count; i++) {
        threeMarkPool.push(lvl.code);
      }
    });

    const sixMarkPool: KnowledgeLevelCode[] = [];
    sixMarkQuota.forEach((count, lvl) => {
      for (let i = 0; i < count; i++) {
        sixMarkPool.push(lvl.code);
      }
    });

    // Shuffle pools slightly to avoid clustering
    shuffleArray(threeMarkPool);
    shuffleArray(sixMarkPool);

    let pool3Index = 0;
    let pool6Index = 0;
    const generatedQuestions: any[] = [];

    const notesDelimiter = '\n\n--- REFERENCE STUDY NOTES ---\n';
    const partNotesDelimiter = '\n\n--- PART NOTES ---\n';

    for (const mod of modulesToProcess) {
      const partsToProcess = targetPartLabel
        ? mod.parts.filter((p) => p.label === targetPartLabel)
        : mod.parts;

      const co = (mod.coMappings.split(',')[0] || 'CO1').trim();

      // Resolve reference notes for this module
      let moduleNotes = '';
      if (mod.syllabusText?.includes(notesDelimiter)) {
        moduleNotes = mod.syllabusText.split(notesDelimiter)[1] || '';
      }

      for (const part of partsToProcess) {
        const partKey = `${mod.number}_${part.label}`;
        const quota = customPartQuotas?.[partKey];
        const count3 = quota?.threeMarks ? Math.max(1, Math.min(10, Number(quota.threeMarks))) : defaultThreeMarks;
        const count6 = quota?.sixMarks ? Math.max(1, Math.min(10, Number(quota.sixMarks))) : defaultSixMarks;

        const part3KLevels: KnowledgeLevelCode[] = [];
        for (let i = 0; i < count3; i++) {
          part3KLevels.push(threeMarkPool[pool3Index % threeMarkPool.length] || kLevels[i % kLevels.length].code);
          pool3Index++;
        }

        const part6KLevels: KnowledgeLevelCode[] = [];
        for (let i = 0; i < count6; i++) {
          part6KLevels.push(sixMarkPool[pool6Index % sixMarkPool.length] || kLevels[i % kLevels.length].code);
          pool6Index++;
        }

        // Resolve clean topics & part-specific notes
        let cleanPartTopics = part.topics || '';
        let partNotes = '';
        if (cleanPartTopics.includes(partNotesDelimiter)) {
          const splitPart = cleanPartTopics.split(partNotesDelimiter);
          cleanPartTopics = splitPart[0];
          partNotes = splitPart[1] || '';
        }

        // Effective notes: specific request override -> part notes -> module notes
        const effectiveNotes = (targetPartLabel && referenceNotes) || partNotes || moduleNotes || referenceNotes || '';

        const partResult = await generatePartQuestionsWithGemini({
          courseName: course.name,
          courseCode: course.code,
          moduleNumber: mod.number,
          moduleTitle: mod.title,
          partLabel: part.label as PartLabel,
          partTitle: part.title,
          partTopics: cleanPartTopics,
          co,
          threeMarkKLevels: part3KLevels,
          sixMarkKLevels: part6KLevels,
          customApiKey,
          referenceNotes: effectiveNotes,
        });

        // Save generated questions to DB
        // If replacing for single part or module, remove previous
        await prisma.question.deleteMany({
          where: {
            courseId,
            moduleId: mod.id,
            partLabel: part.label,
          },
        });

        for (const q of partResult.threeMarkQuestions) {
          const created = await prisma.question.create({
            data: {
              courseId,
              moduleId: mod.id,
              partId: part.id,
              partLabel: part.label,
              text: q.text,
              marks: 3,
              co: q.co || co,
              knowledgeLevel: q.knowledgeLevel,
              status: 'draft', // Generated in draft mode: requires user verification & approval
              source: 'AI',
              answerOutline: q.answerOutline,
            },
          });
          generatedQuestions.push(created);
        }

        for (const q of partResult.sixMarkQuestions) {
          const created = await prisma.question.create({
            data: {
              courseId,
              moduleId: mod.id,
              partId: part.id,
              partLabel: part.label,
              text: q.text,
              marks: 6,
              co: q.co || co,
              knowledgeLevel: q.knowledgeLevel,
              status: 'draft', // Generated in draft mode: requires user verification & approval
              source: 'AI',
              answerOutline: q.answerOutline,
            },
          });
          generatedQuestions.push(created);
        }
      }
    }

    const totalQuestionsInCourse = await prisma.question.count({
      where: { courseId },
    });

    return NextResponse.json({
      success: true,
      generatedCount: generatedQuestions.length,
      totalQuestions: totalQuestionsInCourse,
      questions: generatedQuestions,
    });
  } catch (err: any) {
    console.error('Error generating question bank:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

function shuffleArray(arr: any[]) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

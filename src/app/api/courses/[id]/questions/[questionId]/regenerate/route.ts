import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generatePartQuestionsWithGemini } from '@/lib/gemini';
import { KnowledgeLevelCode, PartLabel } from '@/types';

export async function POST(
  req: Request,
  { params }: { params: { id: string; questionId: string } }
) {
  try {
    const { id: courseId, questionId } = params;
    const body = await req.json().catch(() => ({}));
    const { customApiKey, referenceNotes } = body;

    const currentQuestion = await prisma.question.findUnique({
      where: { id: questionId },
      include: {
        module: {
          include: {
            parts: true,
          },
        },
        course: true,
      },
    });

    if (!currentQuestion) {
      return NextResponse.json({ success: false, error: 'Question not found' }, { status: 404 });
    }

    const part = currentQuestion.module.parts.find(
      (p) => p.label === currentQuestion.partLabel
    );

    const k = currentQuestion.knowledgeLevel as KnowledgeLevelCode;

    const notesDelimiter = '\n\n--- REFERENCE STUDY NOTES ---\n';
    let effectiveNotes = referenceNotes || '';
    if (!effectiveNotes && currentQuestion.module.syllabusText?.includes(notesDelimiter)) {
      effectiveNotes = currentQuestion.module.syllabusText.split(notesDelimiter)[1] || '';
    }

    // Generate questions for this part
    const partResult = await generatePartQuestionsWithGemini({
      courseName: currentQuestion.course.name,
      courseCode: currentQuestion.course.code,
      moduleNumber: currentQuestion.module.number,
      moduleTitle: currentQuestion.module.title,
      partLabel: currentQuestion.partLabel as PartLabel,
      partTitle: part?.title || `Part ${currentQuestion.partLabel}`,
      partTopics: part?.topics || '',
      co: currentQuestion.co,
      threeMarkKLevels: [k, k],
      sixMarkKLevels: [k, k],
      customApiKey,
      referenceNotes: effectiveNotes,
    });

    const newCandidates =
      currentQuestion.marks === 3
        ? partResult.threeMarkQuestions
        : partResult.sixMarkQuestions;

    const chosen = newCandidates[0];

    const updated = await prisma.question.update({
      where: { id: questionId },
      data: {
        text: chosen.text,
        knowledgeLevel: chosen.knowledgeLevel,
        answerOutline: chosen.answerOutline,
        source: 'AI',
        status: 'draft', // Regenerated question requires user approval
      },
      include: {
        module: { select: { number: true, title: true } },
      },
    });

    return NextResponse.json({ success: true, question: updated });
  } catch (err: any) {
    console.error('Error regenerating question:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


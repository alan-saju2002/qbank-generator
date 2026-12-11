import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateQuestionBankDocx, generateQuestionPaperDocx } from '@/lib/docxExport';
import { generateQuestionBankPdfBuffer, generateQuestionPaperPdfBuffer } from '@/lib/pdfExport';
import { KnowledgeLevelCode, PartLabel, QuestionItem } from '@/types';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'qbank'; // 'qbank' | 'paper'
    const format = searchParams.get('format') || 'docx'; // 'docx' | 'pdf'
    const paperId = searchParams.get('paperId');
    const includeAnswerKey = searchParams.get('includeAnswerKey') === 'true';

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          orderBy: { number: 'asc' },
          include: { parts: { orderBy: { order: 'asc' } } },
        },
        questions: {
          orderBy: [{ module: { number: 'asc' } }, { partLabel: 'asc' }, { marks: 'asc' }],
          include: { module: { select: { number: true, title: true } } },
        },
        questionPapers: true,
      },
    });

    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found' }, { status: 404 });
    }

    const courseInfo = {
      name: course.name,
      code: course.code,
      semester: course.semester,
      examDuration: course.examDuration,
      maxMarks: course.maxMarks,
    };

    const modules = course.modules.map((m) => ({
      number: m.number,
      title: m.title,
    }));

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

    if (type === 'qbank') {
      const sanitizedCode = course.code.replace(/[^a-zA-Z0-9_-]/g, '_');
      if (format === 'docx') {
        const buffer = await generateQuestionBankDocx(courseInfo, modules, allQuestions);
        return new NextResponse(new Uint8Array(buffer), {
          headers: {
            'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition': `attachment; filename="${sanitizedCode}_Question_Bank.docx"`,
          },
        });
      } else {
        const buffer = await generateQuestionBankPdfBuffer(courseInfo, modules, allQuestions);
        return new NextResponse(new Uint8Array(buffer), {
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${sanitizedCode}_Question_Bank.pdf"`,
          },
        });
      }
    } else {
      // Question Paper Export
      let paper = course.questionPapers.find((p) => p.id === paperId);
      if (!paper && course.questionPapers.length > 0) {
        paper = course.questionPapers[0];
      }

      if (!paper) {
        return NextResponse.json({ success: false, error: 'No question paper found to export.' }, { status: 404 });
      }

      const selectedIds: string[] = JSON.parse(paper.selectedQuestionIds || '[]');
      const paperQuestions = allQuestions.filter((q) => selectedIds.includes(q.id));
      const paperConfig = paper.paperConfig ? JSON.parse(paper.paperConfig) : null;

      // Sort by marks: 3-marks first, then 6-marks
      paperQuestions.sort((a, b) => a.marks - b.marks || a.moduleNumber - b.moduleNumber);

      const sanitizedCode = course.code.replace(/[^a-zA-Z0-9_-]/g, '_');
      const setNameSanitized = paper.setName.replace(/[^a-zA-Z0-9_-]/g, '_');

      if (format === 'docx') {
        const buffer = await generateQuestionPaperDocx(
          courseInfo,
          paper.setName,
          paperQuestions,
          includeAnswerKey,
          paperConfig
        );
        return new NextResponse(new Uint8Array(buffer), {
          headers: {
            'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition': `attachment; filename="${sanitizedCode}_Question_Paper_${setNameSanitized}.docx"`,
          },
        });
      } else {
        const buffer = await generateQuestionPaperPdfBuffer(
          courseInfo,
          paper.setName,
          paperQuestions,
          includeAnswerKey,
          paperConfig
        );
        return new NextResponse(new Uint8Array(buffer), {
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${sanitizedCode}_Question_Paper_${setNameSanitized}.pdf"`,
          },
        });
      }
    }
  } catch (err: any) {
    console.error('Export error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { extractTextFromFile } from '@/lib/fileParser';
import { parseSyllabusWithGemini } from '@/lib/gemini';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const course = await prisma.course.findUnique({
      where: { id: params.id },
      include: { courseOutcomes: true },
    });

    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found' }, { status: 404 });
    }

    let syllabusText = '';
    let referenceNotes = '';
    let partsPerModule = 4;
    let moduleCount = 5;
    let customApiKey: string | undefined;

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const textParam = formData.get('syllabusText') as string | null;
      const notesFile = formData.get('notesFile') as File | null;
      const notesTextParam = formData.get('referenceNotes') as string | null;
      const partsParam = formData.get('partsPerModule') as string | null;
      const countParam = formData.get('moduleCount') as string | null;
      customApiKey = (formData.get('customApiKey') as string) || undefined;

      if (partsParam && !isNaN(Number(partsParam))) {
        partsPerModule = Math.max(1, Math.min(10, Number(partsParam)));
      }
      if (countParam && !isNaN(Number(countParam))) {
        moduleCount = Math.max(1, Math.min(10, Number(countParam)));
      }

      if (file && typeof file !== 'string') {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        syllabusText = await extractTextFromFile(buffer, file.name, file.type);
      } else if (textParam) {
        syllabusText = textParam;
      }

      if (notesFile && typeof notesFile !== 'string') {
        const arrayBuffer = await notesFile.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        referenceNotes = await extractTextFromFile(buffer, notesFile.name, notesFile.type);
      } else if (notesTextParam) {
        referenceNotes = notesTextParam;
      }
    } else {
      const body = await req.json();
      syllabusText = body.syllabusText || '';
      referenceNotes = body.referenceNotes || '';
      if (body.partsPerModule) {
        partsPerModule = Math.max(1, Math.min(10, Number(body.partsPerModule)));
      }
      if (body.moduleCount) {
        moduleCount = Math.max(1, Math.min(10, Number(body.moduleCount)));
      }
      customApiKey = body.customApiKey;
    }

    if (!syllabusText || syllabusText.trim().length < 20) {
      return NextResponse.json(
        { success: false, error: 'Please provide syllabus text or upload a valid PDF/DOCX file.' },
        { status: 400 }
      );
    }

    const availableCOs = course.courseOutcomes.map((co) => co.code);

    const parsed = await parseSyllabusWithGemini(
      syllabusText,
      course.name,
      availableCOs,
      partsPerModule,
      moduleCount,
      customApiKey,
      referenceNotes
    );

    return NextResponse.json({
      success: true,
      extractedTextLength: syllabusText.length,
      referenceNotesLength: referenceNotes.length,
      partsPerModule,
      moduleCount,
      modules: parsed.modules,
    });
  } catch (err: any) {
    console.error('Error parsing syllabus:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


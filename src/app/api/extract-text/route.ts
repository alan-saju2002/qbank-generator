import { NextResponse } from 'next/server';
import { extractTextFromFile } from '@/lib/fileParser';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file || typeof file === 'string') {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const text = await extractTextFromFile(buffer, file.name, file.type);

    return NextResponse.json({
      success: true,
      filename: file.name,
      text,
      charCount: text.length,
    });
  } catch (err: any) {
    console.error('Error extracting text from file:', err);
    return NextResponse.json({ success: false, error: err.message || 'Failed to extract text' }, { status: 500 });
  }
}


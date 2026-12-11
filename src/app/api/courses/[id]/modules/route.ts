import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const body = await req.json();
    const { modules } = body; // Array of 5 modules with parts A, B, C, D

    if (!Array.isArray(modules) || modules.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least 1 module is required.' },
        { status: 400 }
      );
    }

    // Verify each module has at least one part
    for (const mod of modules) {
      if (!Array.isArray(mod.parts) || mod.parts.length === 0) {
        return NextResponse.json(
          { success: false, error: `Module ${mod.number} must have at least 1 part.` },
          { status: 400 }
        );
      }
    }

    // Clear existing modules, parts, and questions if any, to lock this clean structure
    await prisma.$transaction(async (tx) => {
      // Find existing modules
      const existingModules = await tx.module.findMany({
        where: { courseId },
        select: { id: true },
      });

      const existingModuleIds = existingModules.map((m) => m.id);

      await tx.question.deleteMany({
        where: { moduleId: { in: existingModuleIds } },
      });

      await tx.part.deleteMany({
        where: { moduleId: { in: existingModuleIds } },
      });

      await tx.module.deleteMany({
        where: { courseId },
      });

      // Insert new modules and parts
      for (const mod of modules) {
        const coString = Array.isArray(mod.coMappings) ? mod.coMappings.join(', ') : mod.coMappings || '';
        const savedSyllabus = mod.referenceNotes && mod.referenceNotes.trim()
          ? `${mod.syllabusText || ''}\n\n--- REFERENCE STUDY NOTES ---\n${mod.referenceNotes.trim()}`
          : (mod.syllabusText || '');

        const createdMod = await tx.module.create({
          data: {
            courseId,
            number: mod.number,
            title: mod.title,
            syllabusText: savedSyllabus,
            coMappings: coString,
          },
        });

        for (let idx = 0; idx < mod.parts.length; idx++) {
          const p = mod.parts[idx];
          const partNotesDelimiter = '\n\n--- PART NOTES ---\n';
          const partTopics = p.referenceNotes && p.referenceNotes.trim()
            ? `${p.topics || ''}${partNotesDelimiter}${p.referenceNotes.trim()}`
            : (p.topics || '');

          await tx.part.create({
            data: {
              moduleId: createdMod.id,
              label: p.label,
              title: p.title,
              topics: partTopics,
              order: idx + 1,
            },
          });
        }
      }
    });

    const savedCourse = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          orderBy: { number: 'asc' },
          include: { parts: { orderBy: { order: 'asc' } } },
        },
      },
    });

    return NextResponse.json({ success: true, course: savedCourse });
  } catch (err: any) {
    console.error('Error saving modules:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}


import {
  Document,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  BorderStyle,
  Header,
  Footer,
  PageNumber,
} from 'docx';
import { QuestionItem, PaperConfig } from '@/types';

interface CourseInfo {
  name: string;
  code: string;
  semester: string;
  examDuration: string;
  maxMarks: number;
  institutionName?: string | null;
  examTitle?: string | null;
}

/**
 * Generates a professionally styled DOCX Question Bank document.
 */
export async function generateQuestionBankDocx(
  course: CourseInfo,
  modules: { number: number; title: string }[],
  questions: QuestionItem[]
): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];

  const institution = course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)';

  // Header Title
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: institution.toUpperCase(),
          bold: true,
          size: 24,
          color: '1E3A8A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: 'COURSE QUESTION BANK',
          bold: true,
          size: 28,
          color: '111827',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: `${course.code} - ${course.name} (${course.semester})`,
          bold: true,
          size: 22,
          color: '374151',
        }),
      ],
    })
  );

  // Group by Module -> Part
  for (const mod of modules) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 300, after: 120 },
        children: [
          new TextRun({
            text: `MODULE ${mod.number}: ${mod.title}`,
            bold: true,
            size: 24,
            color: '1E3A8A',
          }),
        ],
      })
    );

    const parts = Array.from(
      new Set(questions.filter((q) => q.moduleNumber === mod.number).map((q) => q.partLabel))
    ).sort();
    for (const part of parts) {
      const partQuestions = questions.filter(
        (q) => q.moduleNumber === mod.number && q.partLabel === part
      );

      if (partQuestions.length === 0) continue;

      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 100 },
          children: [
            new TextRun({
              text: `Part ${part}`,
              bold: true,
              size: 20,
              color: '4B5563',
            }),
          ],
        })
      );

      // Table Header Row
      const tableRows: TableRow[] = [
        new TableRow({
          tableHeader: true,
          children: [
            createTableCell('Q.No', 800, true, 'E5E7EB', AlignmentType.CENTER),
            createTableCell('Question', 5800, true, 'E5E7EB', AlignmentType.LEFT),
            createTableCell('Marks', 800, true, 'E5E7EB', AlignmentType.CENTER),
            createTableCell('CO', 800, true, 'E5E7EB', AlignmentType.CENTER),
            createTableCell('Level', 800, true, 'E5E7EB', AlignmentType.CENTER),
          ],
        }),
      ];

      // Question Rows
      partQuestions.forEach((q, idx) => {
        tableRows.push(
          new TableRow({
            children: [
              createTableCell(`${idx + 1}`, 800, false, 'FFFFFF', AlignmentType.CENTER),
              createTableCell(q.text, 5800, false, 'FFFFFF', AlignmentType.LEFT),
              createTableCell(`${q.marks}`, 800, false, 'FFFFFF', AlignmentType.CENTER),
              createTableCell(q.co, 800, false, 'FFFFFF', AlignmentType.CENTER),
              createTableCell(q.knowledgeLevel, 800, false, 'FFFFFF', AlignmentType.CENTER),
            ],
          })
        );
      });

      children.push(
        new Table({
          width: { size: 9000, type: WidthType.DXA },
          rows: tableRows,
        }),
        new Paragraph({ spacing: { after: 120 } })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${course.code} - Question Bank`,
                    size: 16,
                    color: '9CA3AF',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES],
                    size: 16,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const { Packer } = await import('docx');
  return await Packer.toBuffer(doc);
}

/**
 * Generates an authentic university-standard Question Paper DOCX, modeled after
 * actual Autonomous College / KTU / University examination question papers.
 */
export async function generateQuestionPaperDocx(
  course: CourseInfo,
  setName: string,
  questions: QuestionItem[],
  includeAnswerKey = false,
  config?: PaperConfig | null
): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];

  const institution = config?.institutionName || course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai\n(Autonomous)';
  const examTitle = config?.examTitle || course.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)';
  const duration = config?.examDuration || course.examDuration || '3 Hours';
  const maxMarks = config?.maxMarks || course.maxMarks || 60;
  const marksA = config?.partAMarksPerQuestion || 3;
  const marksB = config?.partBMarksPerQuestion || 6;
  const choiceMode = config?.partBChoiceMode || 'OR';

  // 1. Reg. No. and Name Header Line
  const headerMetaTable = new Table({
    width: { size: 9000, type: WidthType.DXA },
    borders: {
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        children: [
          createTableCell('Reg. No: .........................................', 4500, true, undefined, AlignmentType.LEFT),
          createTableCell('Name: .........................................', 4500, true, undefined, AlignmentType.RIGHT),
        ],
      }),
    ],
  });
  children.push(headerMetaTable, new Paragraph({ spacing: { after: 120 } }));

  // 2. Institution Banner & Exam Info
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: institution.toUpperCase(),
          bold: true,
          size: 22,
          color: '111827',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: examTitle,
          bold: true,
          size: 20,
          color: '1F2937',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: `${course.code} - ${course.name}`,
          bold: true,
          size: 22,
          color: '1E3A8A',
        }),
      ],
    })
  );

  // 3. Meta info line: Duration, Set, Max. Marks
  const metaLineTable = new Table({
    width: { size: 9000, type: WidthType.DXA },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: '9CA3AF' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: '9CA3AF' },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        children: [
          createTableCell(`Duration: ${duration}`, 3000, true, undefined, AlignmentType.LEFT),
          createTableCell(`Set: ${setName}`, 3000, true, undefined, AlignmentType.CENTER),
          createTableCell(`Max. Marks: ${maxMarks}`, 3000, true, undefined, AlignmentType.RIGHT),
        ],
      }),
    ],
  });
  children.push(metaLineTable, new Paragraph({ spacing: { after: 180 } }));

  // Filter Part A and Part B questions
  const partAQuestions = questions.filter((q) => q.marks === marksA || q.marks <= marksA);
  const partBQuestions = questions.filter((q) => q.marks > marksA || q.marks === marksB);

  // 4. PART A
  const partAInstructions = config?.partAInstructions || `Answer All Questions. Each question carries ${marksA} marks.`;
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 180, after: 40 },
      children: [
        new TextRun({
          text: 'Part A',
          bold: true,
          size: 22,
          color: '111827',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: partAInstructions,
          italics: true,
          size: 18,
          color: '4B5563',
        }),
      ],
    })
  );

  const partATableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        createTableCell('Sl. No.', 800, true, 'F3F4F6', AlignmentType.CENTER),
        createTableCell('Questions', 6400, true, 'F3F4F6'),
        createTableCell('Mark', 900, true, 'F3F4F6', AlignmentType.CENTER),
        createTableCell('CO', 900, true, 'F3F4F6', AlignmentType.CENTER),
      ],
    }),
  ];

  partAQuestions.forEach((q, idx) => {
    partATableRows.push(
      new TableRow({
        children: [
          createTableCell(`${idx + 1}.`, 800, false, 'FFFFFF', AlignmentType.CENTER),
          createTableCell(q.text, 6400, false, 'FFFFFF'),
          createTableCell(`${q.marks}`, 900, false, 'FFFFFF', AlignmentType.CENTER),
          createTableCell(`[${q.co}]`, 900, false, 'FFFFFF', AlignmentType.CENTER),
        ],
      })
    );
  });

  children.push(
    new Table({
      width: { size: 9000, type: WidthType.DXA },
      rows: partATableRows,
    }),
    new Paragraph({ spacing: { after: 240 } })
  );

  // 5. PART B
  const partBInstructions = config?.partBInstructions || (choiceMode === 'OR'
    ? `Answer any one question from each module. Each question carries ${marksB} marks.`
    : `Answer All Questions. Each question carries ${marksB} marks.`);

  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 40 },
      children: [
        new TextRun({
          text: 'Part B',
          bold: true,
          size: 22,
          color: '111827',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: partBInstructions,
          italics: true,
          size: 18,
          color: '4B5563',
        }),
      ],
    })
  );

  // Group Part B by module with authentic university "OR" layout
  let qNumCounter = partAQuestions.length + 1;

  for (let modNum = 1; modNum <= 5; modNum++) {
    const modQuestions = partBQuestions.filter((q) => q.moduleNumber === modNum);
    if (modQuestions.length === 0) continue;

    const modTableRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          createTableCell(`Module ${modNum}`, 9000, true, 'E5E7EB', AlignmentType.LEFT),
        ],
      }),
    ];

    modQuestions.forEach((q, qIdx) => {
      if (qIdx > 0 && choiceMode === 'OR') {
        // OR separator row
        modTableRows.push(
          new TableRow({
            children: [
              new TableCell({
                width: { size: 9000, type: WidthType.DXA },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 40, after: 40 },
                    children: [
                      new TextRun({
                        text: 'OR',
                        bold: true,
                        size: 18,
                        color: '1F2937',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      }

      // Question sub-row table
      modTableRows.push(
        new TableRow({
          children: [
            new TableCell({
              width: { size: 9000, type: WidthType.DXA },
              children: [
                new Table({
                  width: { size: 8800, type: WidthType.DXA },
                  borders: {
                    top: { style: BorderStyle.NONE },
                    bottom: { style: BorderStyle.NONE },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE },
                    insideHorizontal: { style: BorderStyle.NONE },
                    insideVertical: { style: BorderStyle.NONE },
                  },
                  rows: [
                    new TableRow({
                      children: [
                        createTableCell(`${qNumCounter}.`, 700, false, undefined, AlignmentType.CENTER),
                        createTableCell(q.text, 6500, false),
                        createTableCell(`${q.marks}`, 800, false, undefined, AlignmentType.CENTER),
                        createTableCell(`[${q.co}]`, 800, false, undefined, AlignmentType.CENTER),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
      qNumCounter++;
    });

    children.push(
      new Table({
        width: { size: 9000, type: WidthType.DXA },
        rows: modTableRows,
      }),
      new Paragraph({ spacing: { after: 140 } })
    );
  }

  // 6. Optional Scheme of Evaluation & Answer Key Page
  if (includeAnswerKey) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        pageBreakBefore: true,
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: 'ANSWER KEY & SCHEME OF EVALUATION',
            bold: true,
            size: 26,
            color: '1E3A8A',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: `${course.code} - ${course.name} | ${setName}`,
            bold: true,
            size: 20,
            color: '4B5563',
          }),
        ],
      })
    );

    questions.forEach((q, idx) => {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 40 },
          children: [
            new TextRun({
              text: `${idx + 1}. `,
              bold: true,
              size: 19,
              color: '111827',
            }),
            new TextRun({
              text: q.text,
              italics: true,
              size: 19,
              color: '374151',
            }),
            new TextRun({
              text: ` [${q.marks} Marks, ${q.co}, ${q.knowledgeLevel}]`,
              bold: true,
              size: 17,
              color: '2563EB',
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: `Answer / Scheme: `,
              bold: true,
              size: 18,
              color: '047857',
            }),
            new TextRun({
              text: q.answerOutline || 'Step-by-step formula derivation, explanation diagrams, and evaluation rubrics.',
              size: 18,
            }),
          ],
        })
      );
    });
  }

  const doc = new Document({
    sections: [
      {
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES],
                    size: 16,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const { Packer } = await import('docx');
  return await Packer.toBuffer(doc);
}

function createTableCell(
  text: string,
  widthDxa: number,
  isBold = false,
  shadingColor?: string,
  alignment: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT
): TableCell {
  return new TableCell({
    width: { size: widthDxa, type: WidthType.DXA },
    shading: shadingColor ? { fill: shadingColor } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment,
        children: [
          new TextRun({
            text,
            bold: isBold,
            size: 18,
          }),
        ],
      }),
    ],
  });
}

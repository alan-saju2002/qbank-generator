import React from 'react';
import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer';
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

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 9.5,
    fontFamily: 'Helvetica',
    color: '#1f2937',
  },
  regHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 8,
  },
  institutionTitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  examTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 3,
  },
  courseTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#1e3a8a',
    textAlign: 'center',
    marginBottom: 8,
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderTopWidth: 0.8,
    borderTopColor: '#9ca3af',
    borderBottomWidth: 0.8,
    borderBottomColor: '#9ca3af',
    marginBottom: 10,
    fontSize: 9,
  },
  metaBold: {
    fontFamily: 'Helvetica-Bold',
  },
  partHeader: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginTop: 8,
    marginBottom: 2,
  },
  partInstructions: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Oblique',
    color: '#4b5563',
    marginBottom: 6,
  },
  table: {
    width: '100%',
    marginVertical: 4,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#e5e7eb',
    minHeight: 20,
    alignItems: 'center',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderTopWidth: 1,
    borderTopColor: '#d1d5db',
    borderBottomWidth: 1,
    borderBottomColor: '#d1d5db',
    minHeight: 20,
    alignItems: 'center',
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.5,
  },
  moduleHeaderRow: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 3,
    paddingHorizontal: 6,
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
    color: '#1f2937',
    marginTop: 4,
    borderTopWidth: 0.5,
    borderTopColor: '#d1d5db',
  },
  orRow: {
    textAlign: 'center',
    fontFamily: 'Helvetica-Bold',
    fontSize: 9,
    color: '#111827',
    paddingVertical: 3,
  },
  colSlNo: { width: '8%', textAlign: 'center' },
  colQuestion: { width: '74%', paddingRight: 6 },
  colMarks: { width: '9%', textAlign: 'center' },
  colCO: { width: '9%', textAlign: 'center' },
  outlineBox: {
    backgroundColor: '#f9fafb',
    borderLeftWidth: 2,
    borderLeftColor: '#10b981',
    padding: 5,
    marginVertical: 3,
  },
  outlineTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#111827',
    marginBottom: 1.5,
  },
  outlineText: {
    fontSize: 8,
    color: '#374151',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: '#9ca3af',
    borderTopWidth: 0.5,
    borderTopColor: '#e5e7eb',
    paddingTop: 4,
  },
});

export const QuestionBankPDF: React.FC<{
  course: CourseInfo;
  modules: { number: number; title: string }[];
  questions: QuestionItem[];
}> = ({ course, modules, questions }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <Text style={styles.institutionTitle}>
        {course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)'}
      </Text>
      <Text style={styles.examTitle}>COURSE QUESTION BANK</Text>
      <Text style={styles.courseTitle}>
        {course.code} - {course.name} ({course.semester})
      </Text>

      {modules.map((mod) => (
        <View key={mod.number} wrap={false} style={{ marginBottom: 8 }}>
          <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#1e3a8a', backgroundColor: '#f3f4f6', padding: 3 }}>
            Module {mod.number}: {mod.title}
          </Text>

          {Array.from(new Set(questions.filter((q) => q.moduleNumber === mod.number).map((q) => q.partLabel))).sort().map((part) => {
            const partQuestions = questions.filter(
              (q) => q.moduleNumber === mod.number && q.partLabel === part
            );
            if (partQuestions.length === 0) return null;

            return (
              <View key={part} style={{ marginBottom: 4 }}>
                <Text style={{ fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#4b5563', marginVertical: 2 }}>
                  Part {part}
                </Text>
                <View style={styles.table}>
                  <View style={styles.tableHeaderRow}>
                    <Text style={styles.colSlNo}>#</Text>
                    <Text style={styles.colQuestion}>Question</Text>
                    <Text style={styles.colMarks}>Marks</Text>
                    <Text style={styles.colCO}>CO</Text>
                  </View>
                  {partQuestions.map((q, idx) => (
                    <View key={q.id || idx} style={styles.tableRow}>
                      <Text style={styles.colSlNo}>{idx + 1}</Text>
                      <Text style={styles.colQuestion}>{q.text}</Text>
                      <Text style={styles.colMarks}>{q.marks}</Text>
                      <Text style={styles.colCO}>{q.co}</Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      ))}

      <View style={styles.footer} fixed>
        <Text>{course.code} - Question Bank</Text>
        <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  </Document>
);

export const QuestionPaperPDF: React.FC<{
  course: CourseInfo;
  setName: string;
  questions: QuestionItem[];
  includeAnswerKey?: boolean;
  config?: PaperConfig | null;
}> = ({ course, setName, questions, includeAnswerKey = false, config }) => {
  const marksA = config?.partAMarksPerQuestion || 3;
  const marksB = config?.partBMarksPerQuestion || 6;
  const choiceMode = config?.partBChoiceMode || 'OR';

  const partAQuestions = questions.filter((q) => q.marks === marksA || q.marks <= marksA);
  const partBQuestions = questions.filter((q) => q.marks > marksA || q.marks === marksB);

  const institution = config?.institutionName || course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)';
  const examTitle = config?.examTitle || course.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)';
  const duration = config?.examDuration || course.examDuration || '3 Hours';
  const maxMarks = config?.maxMarks || course.maxMarks || 60;

  let bCounter = partAQuestions.length + 1;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.regHeader}>
          <Text>Reg. No: .........................................</Text>
          <Text>Name: .........................................</Text>
        </View>

        <Text style={styles.institutionTitle}>{institution}</Text>
        <Text style={styles.examTitle}>{examTitle}</Text>
        <Text style={styles.courseTitle}>
          {course.code} - {course.name}
        </Text>

        <View style={styles.metaGrid}>
          <Text>Duration: <Text style={styles.metaBold}>{duration}</Text></Text>
          <Text>Set: <Text style={styles.metaBold}>{setName}</Text></Text>
          <Text>Max. Marks: <Text style={styles.metaBold}>{maxMarks}</Text></Text>
        </View>

        {/* Part A */}
        <Text style={styles.partHeader}>Part A</Text>
        <Text style={styles.partInstructions}>
          {config?.partAInstructions || `Answer All Questions. Each question carries ${marksA} marks.`}
        </Text>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={styles.colSlNo}>Sl. No.</Text>
            <Text style={styles.colQuestion}>Questions</Text>
            <Text style={styles.colMarks}>Mark</Text>
            <Text style={styles.colCO}>CO</Text>
          </View>
          {partAQuestions.map((q, idx) => (
            <View key={q.id || idx} style={styles.tableRow}>
              <Text style={styles.colSlNo}>{idx + 1}.</Text>
              <Text style={styles.colQuestion}>{q.text}</Text>
              <Text style={styles.colMarks}>{q.marks}</Text>
              <Text style={styles.colCO}>[{q.co}]</Text>
            </View>
          ))}
        </View>

        {/* Part B */}
        <Text style={[styles.partHeader, { marginTop: 10 }]}>Part B</Text>
        <Text style={styles.partInstructions}>
          {config?.partBInstructions || (choiceMode === 'OR'
            ? `Answer any one question from each module. Each question carries ${marksB} marks.`
            : `Answer All Questions. Each question carries ${marksB} marks.`)}
        </Text>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={styles.colSlNo}>Sl. No.</Text>
            <Text style={styles.colQuestion}>Questions</Text>
            <Text style={styles.colMarks}>Mark</Text>
            <Text style={styles.colCO}>CO</Text>
          </View>

          {[1, 2, 3, 4, 5].map((modNum) => {
            const modQs = partBQuestions.filter((q) => q.moduleNumber === modNum);
            if (modQs.length === 0) return null;

            return (
              <View key={modNum} wrap={false}>
                <View style={styles.moduleHeaderRow}>
                  <Text>Module {modNum}</Text>
                </View>

                {modQs.map((q, qIdx) => {
                  const currentQNo = bCounter++;
                  return (
                    <React.Fragment key={q.id || qIdx}>
                      {qIdx > 0 && choiceMode === 'OR' && (
                        <Text style={styles.orRow}>OR</Text>
                      )}
                      <View style={styles.tableRow}>
                        <Text style={styles.colSlNo}>{currentQNo}.</Text>
                        <Text style={styles.colQuestion}>{q.text}</Text>
                        <Text style={styles.colMarks}>{q.marks}</Text>
                        <Text style={styles.colCO}>[{q.co}]</Text>
                      </View>
                    </React.Fragment>
                  );
                })}
              </View>
            );
          })}
        </View>

        <View style={styles.footer} fixed>
          <Text>{course.code} | {setName}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>

      {includeAnswerKey && (
        <Page size="A4" style={styles.page}>
          <View style={styles.regHeader}>
            <Text>Reg. No: .........................................</Text>
            <Text>Name: .........................................</Text>
          </View>

          <Text style={styles.institutionTitle}>ANSWER KEY &amp; SCHEME OF EVALUATION</Text>
          <Text style={styles.examTitle}>{examTitle}</Text>
          <Text style={styles.courseTitle}>
            {course.code} - {course.name} | {setName}
          </Text>

          <View style={styles.metaGrid}>
            <Text>Duration: <Text style={styles.metaBold}>{duration}</Text></Text>
            <Text>Max. Marks: <Text style={styles.metaBold}>{maxMarks}</Text></Text>
          </View>

          {questions.map((q, idx) => (
            <View key={q.id || idx} style={styles.outlineBox} wrap={false}>
              <Text style={styles.outlineTitle}>
                {idx + 1}. ({q.marks} Marks | [{q.co}] | {q.knowledgeLevel}): {q.text}
              </Text>
              <Text style={styles.outlineText}>
                Key Outline / Rubrics: {q.answerOutline || 'Step-by-step formula derivation, explanation diagrams, and evaluation rubrics.'}
              </Text>
            </View>
          ))}

          <View style={styles.footer} fixed>
            <Text>Evaluation Scheme | {course.code}</Text>
            <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
          </View>
        </Page>
      )}
    </Document>
  );
};

async function streamToBuffer(stream: any): Promise<Buffer> {
  if (Buffer.isBuffer(stream)) return stream;
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    stream.on('data', (chunk: any) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', (err: any) => reject(err));
  });
}

export async function generateQuestionBankPdfBuffer(
  course: CourseInfo,
  modules: { number: number; title: string }[],
  questions: QuestionItem[]
): Promise<Buffer> {
  const doc = <QuestionBankPDF course={course} modules={modules} questions={questions} />;
  const stream = await pdf(doc).toBuffer();
  return await streamToBuffer(stream);
}

export async function generateQuestionPaperPdfBuffer(
  course: CourseInfo,
  setName: string,
  questions: QuestionItem[],
  includeAnswerKey = false,
  config?: PaperConfig | null
): Promise<Buffer> {
  const doc = (
    <QuestionPaperPDF
      course={course}
      setName={setName}
      questions={questions}
      includeAnswerKey={includeAnswerKey}
      config={config}
    />
  );
  const stream = await pdf(doc).toBuffer();
  return await streamToBuffer(stream);
}

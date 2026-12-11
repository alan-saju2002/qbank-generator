'use client';

import React, { useState } from 'react';
import {
  Download,
  FileCheck,
  ArrowLeft,
  Building,
  GraduationCap,
} from 'lucide-react';
import { QuestionItem, PaperConfig } from '@/types';

interface Step7Props {
  courseId: string;
  course: any;
  currentPaperId?: string | null;
  onBack?: () => void;
}

export function Step7Export({ courseId, course, currentPaperId, onBack }: Step7Props) {
  const [activeTab, setActiveTab] = useState<'paper' | 'qbank'>('paper');
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const selectedPaper =
    course.questionPapers?.find((p: any) => p.id === currentPaperId) ||
    course.questionPapers?.[0];

  const paperConfig: PaperConfig = selectedPaper?.paperConfig
    ? JSON.parse(selectedPaper.paperConfig)
    : {
        partAQuestionsPerModule: 2,
        partAMarksPerQuestion: 3,
        partAInstructions: 'Answer All Questions. Each question carries 3 marks.',
        partBQuestionsPerModule: 2,
        partBMarksPerQuestion: 6,
        partBChoiceMode: 'OR',
        partBInstructions: 'Answer any one question from each module. Each question carries 6 marks.',
        institutionName: course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)',
        examTitle: course.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)',
        maxMarks: course.maxMarks || 60,
        examDuration: course.examDuration || '3 Hours',
      };

  const paperQuestionIds: string[] = selectedPaper
    ? JSON.parse(selectedPaper.selectedQuestionIds || '[]')
    : [];

  const paperQuestions: QuestionItem[] = course.questions
    ?.filter((q: any) => paperQuestionIds.includes(q.id))
    ?.map((q: any) => ({
      ...q,
      moduleNumber: q.module?.number || 1,
    })) || [];

  const marksA = paperConfig.partAMarksPerQuestion || 3;
  const marksB = paperConfig.partBMarksPerQuestion || 6;
  const choiceMode = paperConfig.partBChoiceMode || 'OR';

  const partAQuestions = paperQuestions.filter((q) => q.marks === marksA || q.marks <= marksA);
  const partBQuestions = paperQuestions.filter((q) => q.marks > marksA || q.marks === marksB);

  const handleDownload = async (type: 'qbank' | 'paper', format: 'docx' | 'pdf') => {
    if (format === 'docx') setDownloadingDocx(true);
    if (format === 'pdf') setDownloadingPdf(true);

    try {
      const params = new URLSearchParams({
        type,
        format,
        includeAnswerKey: includeAnswerKey ? 'true' : 'false',
      });
      if (selectedPaper) {
        params.append('paperId', selectedPaper.id);
      }

      const res = await fetch(`/api/courses/${courseId}/export?${params.toString()}`);
      if (!res.ok) throw new Error('Download failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const extension = format === 'docx' ? 'docx' : 'pdf';
      const filename = `${course.code}_${type === 'paper' ? selectedPaper?.setName || 'Question_Paper' : 'Question_Bank'}.${extension}`;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error(err);
      alert('Error downloading file.');
    } finally {
      setDownloadingDocx(false);
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl p-6 shadow-sm border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Download className="w-5 h-5 text-blue-600" />
              Step 7: Document Export (University Examination Model)
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Formatted according to standard Autonomous College &amp; University Examination specifications.
            </p>
          </div>

          <div className="flex items-center gap-2 border rounded-lg p-1 bg-slate-50">
            <button
              type="button"
              onClick={() => setActiveTab('paper')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeTab === 'paper'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Question Paper
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('qbank')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeTab === 'qbank'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Question Bank
            </button>
          </div>
        </div>

        {/* Export Action Card */}
        <div className="p-4 bg-slate-50 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 justify-center md:justify-start">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              Export {activeTab === 'paper' ? `Question Paper (${selectedPaper?.setName || 'Set A'})` : 'Complete Question Bank'}
            </h3>
            <p className="text-xs text-slate-500">
              {activeTab === 'paper'
                ? `Includes Reg No header, Part A (${partAQuestions.length} Qs), Part B (${partBQuestions.length} Qs with ${choiceMode} choice), Marks, and CO tags.`
                : 'Complete 80-question curriculum bank grouped by Module and Part.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeTab === 'paper' && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer bg-white px-3 py-2 rounded-lg border">
                <input
                  type="checkbox"
                  checked={includeAnswerKey}
                  onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Include Evaluation Scheme &amp; Answer Key</span>
              </label>
            )}

            <button
              type="button"
              disabled={downloadingDocx}
              onClick={() => handleDownload(activeTab, 'docx')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingDocx ? 'Generating DOCX...' : 'Download DOCX'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => handleDownload(activeTab, 'pdf')}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
          </div>
        </div>

        {/* Live Document Preview (Matches PDF and DOCX Model) */}
        <div className="border-2 rounded-xl p-6 sm:p-8 bg-white shadow-inner font-sans space-y-6 text-slate-900">
          {activeTab === 'paper' ? (
            /* University Question Paper Format Preview */
            <div className="space-y-6 max-w-4xl mx-auto">
              {/* Reg. No and Name line */}
              <div className="flex justify-between text-xs font-mono font-bold text-slate-700 border-b pb-2">
                <span>Reg. No: .........................................</span>
                <span>Name: .........................................</span>
              </div>

              {/* Institution and Examination Header */}
              <div className="text-center space-y-1">
                <h2 className="text-base font-black tracking-wider uppercase text-slate-900">
                  {paperConfig.institutionName || course.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)'}
                </h2>
                <h3 className="text-xs font-bold text-slate-700">
                  {paperConfig.examTitle || course.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)'}
                </h3>
                <h4 className="text-sm font-bold text-blue-900">
                  {course.code} - {course.name}
                </h4>
              </div>

              {/* Meta Grid */}
              <div className="flex justify-between text-xs py-1.5 border-t border-b font-semibold text-slate-700">
                <div>Duration: <span className="font-bold text-slate-900">{paperConfig.examDuration || course.examDuration || '3 Hours'}</span></div>
                <div>Set: <span className="font-bold text-slate-900">{selectedPaper?.setName || 'Set A'}</span></div>
                <div>Max. Marks: <span className="font-bold text-slate-900">{paperConfig.maxMarks || course.maxMarks || 60}</span></div>
              </div>

              {/* PART A */}
              <div className="space-y-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Part A
                  </h4>
                  <p className="text-[11px] text-slate-600 italic">
                    {paperConfig.partAInstructions || `Answer All Questions. Each question carries ${marksA} marks.`}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b font-semibold">
                        <th className="py-2 px-3 w-16 text-center">Sl. No.</th>
                        <th className="py-2 px-3">Questions</th>
                        <th className="py-2 px-3 w-16 text-center">Mark</th>
                        <th className="py-2 px-3 w-16 text-center">CO</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {partAQuestions.map((q, idx) => (
                        <tr key={q.id || idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-center font-bold text-slate-600 font-mono">
                            {idx + 1}.
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-800">
                            {q.text}
                          </td>
                          <td className="py-2 px-3 text-center font-bold font-mono">
                            {q.marks}
                          </td>
                          <td className="py-2 px-3 text-center font-mono font-semibold text-slate-600">
                            [{q.co}]
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* PART B */}
              <div className="space-y-3 pt-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Part B
                  </h4>
                  <p className="text-[11px] text-slate-600 italic">
                    {paperConfig.partBInstructions || (choiceMode === 'OR'
                      ? `Answer any one question from each module. Each question carries ${marksB} marks.`
                      : `Answer All Questions. Each question carries ${marksB} marks.`)}
                  </p>
                </div>

                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((modNum) => {
                    const modQs = partBQuestions.filter((q) => q.moduleNumber === modNum);
                    if (modQs.length === 0) return null;

                    let qStartNo = partAQuestions.length + ((modNum - 1) * modQs.length) + 1;

                    return (
                      <div key={modNum} className="border rounded-lg overflow-hidden">
                        <div className="bg-slate-100 px-3 py-1.5 font-bold text-xs text-slate-800 border-b">
                          Module {modNum}
                        </div>

                        <div className="p-3 space-y-2">
                          {modQs.map((q, qIdx) => (
                            <React.Fragment key={q.id || qIdx}>
                              {qIdx > 0 && choiceMode === 'OR' && (
                                <div className="text-center font-bold text-xs text-slate-900 py-1 uppercase tracking-wider">
                                  OR
                                </div>
                              )}
                              <div className="flex items-start justify-between text-xs py-1 gap-4">
                                <div className="flex gap-2 flex-1">
                                  <span className="font-bold text-slate-600 font-mono w-6 shrink-0">
                                    {qStartNo + qIdx}.
                                  </span>
                                  <p className="text-slate-800 font-medium">{q.text}</p>
                                </div>
                                <div className="flex items-center gap-3 shrink-0 font-mono text-[11px] text-slate-600">
                                  <span className="font-bold text-slate-900">{q.marks}</span>
                                  <span>[{q.co}]</span>
                                </div>
                              </div>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Answer Key Outline Preview */}
              {includeAnswerKey && (
                <div className="mt-8 pt-6 border-t-2 border-dashed space-y-4">
                  <div className="text-center pb-2">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-800">
                      ANSWER KEY &amp; SCHEME OF EVALUATION
                    </h3>
                    <p className="text-xs text-slate-500">{course.code} - {course.name} | {selectedPaper?.setName || 'Set A'}</p>
                  </div>

                  <div className="space-y-3">
                    {paperQuestions.map((q, idx) => (
                      <div key={q.id || idx} className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100 text-xs">
                        <div className="font-bold text-slate-800 mb-1">
                          {idx + 1}. ({q.marks} Marks | [{q.co}] | {q.knowledgeLevel}): {q.text}
                        </div>
                        <p className="text-emerald-900 text-[11px]">
                          <strong>Key Outline / Rubrics:</strong> {q.answerOutline || 'Step-by-step formula derivation, explanation diagrams, and evaluation rubrics.'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Question Bank Preview */
            <div className="space-y-6 max-w-4xl mx-auto">
              <div className="text-center border-b pb-4">
                <h2 className="text-lg font-black tracking-wider uppercase text-blue-900">
                  COURSE QUESTION BANK
                </h2>
                <h3 className="text-base font-bold text-slate-800">
                  {course.name} ({course.code})
                </h3>
                <p className="text-xs text-slate-500">{course.semester} • 80 Curated Questions</p>
              </div>

              {course.modules?.map((mod: any) => (
                <div key={mod.number} className="space-y-3">
                  <h4 className="text-sm font-bold text-blue-900 bg-blue-50 p-2 rounded">
                    Module {mod.number}: {mod.title}
                  </h4>

                  {Array.from(
                    new Set(
                      course.questions
                        ?.filter((q: any) => q.module?.number === mod.number)
                        .map((q: any) => q.partLabel) || []
                    )
                  ).sort().map((part: any) => {
                    const partQs = course.questions?.filter(
                      (q: any) => q.module?.number === mod.number && q.partLabel === part
                    );
                    if (!partQs || partQs.length === 0) return null;

                    return (
                      <div key={part} className="space-y-1.5 pl-3 border-l-2 border-blue-200">
                        <h5 className="text-xs font-bold text-slate-700">Part {part}</h5>
                        {partQs.map((q: any, qIdx: number) => (
                          <div key={q.id || qIdx} className="flex justify-between items-start text-xs py-1 gap-3">
                            <span className="text-slate-800 flex-1">{q.text}</span>
                            <div className="flex gap-2 text-[11px] font-mono text-slate-500 shrink-0">
                              <span className="font-bold text-slate-700">{q.marks}M</span>
                              <span>{q.co}</span>
                              <span className="font-semibold">{q.knowledgeLevel}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-white rounded-lg border"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Question Paper</span>
          </button>
        ) : <div />}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleDownload('paper', 'docx')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Paper (DOCX)</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownload('paper', 'pdf')}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Paper (PDF)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export type KnowledgeLevelCode = string;

export interface KnowledgeLevelDef {
  id?: string;
  code: string; // e.g. "K1", "K2", or custom
  name: string; // e.g. "Remember", "Understand"
  weightage: number; // percentage (0 to 100)
  description?: string;
  verbs?: string[];
}

export const BLOOM_LEVELS: Record<string, { name: string; verbs: string[]; description: string }> = {
  K1: {
    name: 'Remember',
    verbs: ['Define', 'List', 'State', 'Recall', 'Identify', 'Name', 'Recognize', 'Label'],
    description: 'Retrieve relevant knowledge from long-term memory',
  },
  K2: {
    name: 'Understand',
    verbs: ['Explain', 'Describe', 'Summarize', 'Compare', 'Illustrate', 'Classify', 'Distinguish', 'Interpret'],
    description: 'Construct meaning from instructional messages',
  },
  K3: {
    name: 'Apply',
    verbs: ['Apply', 'Solve', 'Compute', 'Demonstrate', 'Implement', 'Calculate', 'Execute', 'Modify'],
    description: 'Carry out or use a procedure in a given situation',
  },
  K4: {
    name: 'Analyse',
    verbs: ['Analyze', 'Differentiate', 'Organize', 'Deconstruct', 'Examine', 'Contrast', 'Correlate', 'Investigate'],
    description: 'Break material into constituent parts and determine how parts relate',
  },
  K5: {
    name: 'Evaluate',
    verbs: ['Evaluate', 'Assess', 'Justify', 'Critique', 'Judge', 'Defend', 'Appraise', 'Recommend'],
    description: 'Make judgments based on criteria and standards',
  },
  K6: {
    name: 'Create',
    verbs: ['Design', 'Construct', 'Formulate', 'Develop', 'Synthesize', 'Plan', 'Generate', 'Compose'],
    description: 'Put elements together to form a novel, coherent whole',
  },
};

export type PartLabel = string;

export interface PartDefinition {
  label: PartLabel;
  title: string;
  topics: string;
  referenceNotes?: string;
}

export interface ModuleDefinition {
  number: number;
  title: string;
  syllabusText: string;
  referenceNotes?: string;
  coMappings: string[];
  parts: PartDefinition[];
}

export interface CourseOutcomeDef {
  code: string; // e.g. "CO1"
  description: string;
}

export interface QuestionItem {
  id: string;
  courseId: string;
  moduleId: string;
  moduleNumber: number;
  partLabel: PartLabel;
  text: string;
  marks: number;
  co: string;
  knowledgeLevel: string;
  status: 'draft' | 'approved';
  source: 'AI' | 'manual';
  answerOutline?: string | null;
}

export interface PartPairing {
  threeMarks: PartLabel[];
  sixMarks: PartLabel[];
}

export interface QuestionQuotaConfig {
  threeMarksPerPart: number; // default: 2 (min: 1, max: 10)
  sixMarksPerPart: number;   // default: 2 (min: 1, max: 10)
  customPartQuotas?: Record<string, { threeMarks: number; sixMarks: number }>;
}

export const VALID_PART_PAIRINGS: PartPairing[] = [
  { threeMarks: ['A', 'C'], sixMarks: ['B', 'D'] },
  { threeMarks: ['B', 'D'], sixMarks: ['A', 'C'] },
  { threeMarks: ['A', 'B'], sixMarks: ['C', 'D'] },
  { threeMarks: ['C', 'D'], sixMarks: ['A', 'B'] },
  { threeMarks: ['A', 'D'], sixMarks: ['B', 'C'] },
  { threeMarks: ['B', 'C'], sixMarks: ['A', 'D'] },
];

export function getPartLetter(index: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return letters[index % letters.length] || `P${index + 1}`;
}

export interface ModulePaperSelection {
  moduleNumber: number;
  pairing: PartPairing;
  threeMarkQuestions: QuestionItem[];
  sixMarkQuestions: QuestionItem[];
}

export interface PaperConfig {
  partAQuestionsPerModule: number; // default: 2 (10 questions total)
  partAMarksPerQuestion: number;   // default: 3
  partAInstructions?: string;      // default: "Answer All Questions. Each question carries 3 marks."
  partBQuestionsPerModule: number; // default: 2 (with OR choice: 1 from each module answered)
  partBMarksPerQuestion: number;   // default: 6
  partBChoiceMode: 'OR' | 'COMPULSORY'; // default: 'OR' ("Answer any one question from each module.")
  partBInstructions?: string;      // default: "Answer any one question from each module. Each question carries 6 marks."
  institutionName?: string;        // e.g. "St. Joseph’s College of Engineering and Technology, Palai (Autonomous)"
  examTitle?: string;              // e.g. "S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)"
  maxMarks?: number;               // e.g. 60 or 90
  examDuration?: string;           // e.g. "3 Hours"
}

export interface PaperGenerationResult {
  setName: string;
  modules: ModulePaperSelection[];
  allQuestions: QuestionItem[];
  coCoverage: Record<string, number>;
  kLevelDistribution: Record<string, { target: number; actual: number }>;
  totalMarks: number;
  config?: PaperConfig;
}

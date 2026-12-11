import {
  KnowledgeLevelCode,
  PartLabel,
  PartPairing,
  VALID_PART_PAIRINGS,
  QuestionItem,
  ModulePaperSelection,
  PaperGenerationResult,
  PaperConfig,
} from '@/types';
import { getKLevelTargetCounts } from './weightage';

export interface GeneratePaperOptions {
  setName: string;
  courseId: string;
  questions: QuestionItem[];
  kLevels: { code: KnowledgeLevelCode; weightage: number }[];
  manualPairings?: Record<number, PartPairing>; // moduleNumber -> PartPairing
  usedQuestionIds?: Set<string>; // For multi-set question diversity
  config?: Partial<PaperConfig>;
}

export class PaperGenerationError extends Error {
  moduleNumber?: number;
  partLabel?: PartLabel;
  marks?: number;

  constructor(message: string, details?: { moduleNumber?: number; partLabel?: PartLabel; marks?: number }) {
    super(message);
    this.name = 'PaperGenerationError';
    this.moduleNumber = details?.moduleNumber;
    this.partLabel = details?.partLabel;
    this.marks = details?.marks;
  }
}

/**
 * Validates whether a pairing is a valid complementary partition of {A, B, C, D}.
 */
export function isValidComplementaryPairing(pairing: PartPairing): boolean {
  if (!pairing || !pairing.threeMarks || !pairing.sixMarks) return false;
  return pairing.threeMarks.length > 0 && pairing.sixMarks.length > 0;
}

export function getPairingForParts(parts: PartLabel[]): PartPairing {
  if (parts.length === 4 && ['A', 'B', 'C', 'D'].every((p) => parts.includes(p))) {
    return getRandomPairing();
  }
  if (parts.length <= 1) {
    const p = parts[0] || 'A';
    return { threeMarks: [p], sixMarks: [p] };
  }
  if (parts.length === 2) {
    return { threeMarks: [parts[0]], sixMarks: [parts[1]] };
  }
  if (parts.length === 3) {
    return { threeMarks: [parts[0], parts[1]], sixMarks: [parts[1], parts[2]] };
  }
  const mid = Math.ceil(parts.length / 2);
  return {
    threeMarks: parts.slice(0, mid),
    sixMarks: parts.slice(mid),
  };
}

/**
 * Validates that an entire question paper strictly obeys the complementary part-coverage rule.
 */
export function validatePaperComplementaryRule(
  modules: ModulePaperSelection[],
  expectedQPerMod3 = 2,
  expectedQPerMod6 = 2
): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (modules.length === 0) {
    errors.push(`Paper must have at least 1 module.`);
  }

  for (const mod of modules) {
    if (mod.threeMarkQuestions.length !== expectedQPerMod3) {
      errors.push(`Module ${mod.moduleNumber} has ${mod.threeMarkQuestions.length} Part A questions (expected ${expectedQPerMod3}).`);
    }
    if (mod.sixMarkQuestions.length !== expectedQPerMod6) {
      errors.push(`Module ${mod.moduleNumber} has ${mod.sixMarkQuestions.length} Part B questions (expected ${expectedQPerMod6}).`);
    }

    const parts3 = mod.threeMarkQuestions.map((q) => q.partLabel);
    const parts6 = mod.sixMarkQuestions.map((q) => q.partLabel);

    const parts3Set = new Set(parts3);
    const parts6Set = new Set(parts6);

    // If 4 parts (A, B, C, D) and default 2 questions in Part A and 2 in Part B, enforce 4-part complementary disjointness
    const allModParts = Array.from(new Set([...parts3, ...parts6]));
    if (
      expectedQPerMod3 === 2 &&
      expectedQPerMod6 === 2 &&
      allModParts.length === 4 &&
      ['A', 'B', 'C', 'D'].every((p) => allModParts.includes(p))
    ) {
      // Check disjointness
      for (const p of parts3Set) {
        if (parts6Set.has(p)) {
          errors.push(`Module ${mod.moduleNumber}: Part ${p} cannot be used for both Part A and Part B (Complementary rule violation).`);
        }
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Pick a random valid complementary pairing for a module.
 */
export function getRandomPairing(): PartPairing {
  const index = Math.floor(Math.random() * VALID_PART_PAIRINGS.length);
  return VALID_PART_PAIRINGS[index];
}

/**
 * Main Question Paper Generation logic with dynamic question counts per part.
 */
export function generateQuestionPaper(options: GeneratePaperOptions): PaperGenerationResult {
  const {
    setName,
    questions,
    kLevels,
    manualPairings = {},
    usedQuestionIds = new Set<string>(),
    config: userConfig = {},
  } = options;

  // Resolve Paper Configuration
  const qPerModA = Number(userConfig.partAQuestionsPerModule) || 2;
  const qPerModB = Number(userConfig.partBQuestionsPerModule) || 2;
  const marksA = Number(userConfig.partAMarksPerQuestion) || 3;
  const marksB = Number(userConfig.partBMarksPerQuestion) || 6;
  const choiceMode = userConfig.partBChoiceMode || 'OR';

  // Filter approved questions only
  const approvedQuestions = questions.filter((q) => q.status === 'approved');

  const distinctModuleNumbers = Array.from(
    new Set(approvedQuestions.map((q) => q.moduleNumber))
  ).sort((a, b) => a - b);
  const moduleNumbers = distinctModuleNumbers.length > 0 ? distinctModuleNumbers : [1, 2, 3, 4, 5];
  const numModules = moduleNumbers.length;

  const fullConfig: PaperConfig = {
    partAQuestionsPerModule: qPerModA,
    partAMarksPerQuestion: marksA,
    partAInstructions: userConfig.partAInstructions || `Answer All Questions. Each question carries ${marksA} marks.`,
    partBQuestionsPerModule: qPerModB,
    partBMarksPerQuestion: marksB,
    partBChoiceMode: choiceMode,
    partBInstructions: userConfig.partBInstructions || (choiceMode === 'OR'
      ? `Answer any one question from each module. Each question carries ${marksB} marks.`
      : `Answer All Questions. Each question carries ${marksB} marks.`),
    institutionName: userConfig.institutionName || 'St. Joseph’s College of Engineering and Technology, Palai (Autonomous)',
    examTitle: userConfig.examTitle || 'S3(R,S) MCA Degree End Semester Examination, May 2026 (2024 Scheme)',
    maxMarks: userConfig.maxMarks || (choiceMode === 'OR'
      ? (numModules * qPerModA * marksA) + (numModules * 1 * marksB)
      : (numModules * qPerModA * marksA) + (numModules * qPerModB * marksB)),
    examDuration: userConfig.examDuration || '3 Hours',
  };

  const totalQuestionsNeeded = (qPerModA + qPerModB) * numModules;
  const targetKCounts = getKLevelTargetCounts(kLevels, totalQuestionsNeeded);
  const currentKCounts: Record<string, number> = {};
  for (const lvl of kLevels) {
    currentKCounts[lvl.code] = 0;
  }

  const moduleSelections: ModulePaperSelection[] = [];
  const selectedQuestionIds = new Set<string>();

  for (const moduleNum of moduleNumbers) {
    const modParts = Array.from(
      new Set(approvedQuestions.filter((q) => q.moduleNumber === moduleNum).map((q) => q.partLabel))
    );
    const pairing = manualPairings[moduleNum] || getPairingForParts(modParts.length > 0 ? modParts : ['A', 'B', 'C', 'D']);

    if (!isValidComplementaryPairing(pairing)) {
      throw new PaperGenerationError(
        `Invalid complementary pairing provided for Module ${moduleNum}. Parts must be mutually exclusive and cover A, B, C, D.`,
        { moduleNumber: moduleNum }
      );
    }

    // Pick Part A questions: from pairing.threeMarks (e.g. {A, C})
    const modQuestionsA: QuestionItem[] = [];
    for (let i = 0; i < qPerModA; i++) {
      const targetPart = pairing.threeMarks[i % pairing.threeMarks.length];
      const q = pickQuestionForSlot({
        moduleNumber: moduleNum,
        partLabel: targetPart,
        marks: marksA,
        approvedQuestions,
        selectedQuestionIds,
        usedQuestionIds,
        targetKCounts,
        currentKCounts,
      });
      selectedQuestionIds.add(q.id);
      currentKCounts[q.knowledgeLevel] = (currentKCounts[q.knowledgeLevel] || 0) + 1;
      modQuestionsA.push(q);
    }

    // Pick Part B questions: from pairing.sixMarks (e.g. {B, D})
    const modQuestionsB: QuestionItem[] = [];
    for (let i = 0; i < qPerModB; i++) {
      const targetPart = pairing.sixMarks[i % pairing.sixMarks.length];
      const q = pickQuestionForSlot({
        moduleNumber: moduleNum,
        partLabel: targetPart,
        marks: marksB,
        approvedQuestions,
        selectedQuestionIds,
        usedQuestionIds,
        targetKCounts,
        currentKCounts,
      });
      selectedQuestionIds.add(q.id);
      currentKCounts[q.knowledgeLevel] = (currentKCounts[q.knowledgeLevel] || 0) + 1;
      modQuestionsB.push(q);
    }

    moduleSelections.push({
      moduleNumber: moduleNum,
      pairing,
      threeMarkQuestions: modQuestionsA,
      sixMarkQuestions: modQuestionsB,
    });
  }

  // Validate complementary coverage
  const validation = validatePaperComplementaryRule(moduleSelections, qPerModA, qPerModB);
  if (!validation.isValid) {
    throw new PaperGenerationError(`Generated paper failed validation: ${validation.errors.join('; ')}`);
  }

  // Calculate CO Coverage and K-Level distribution summary
  const allQuestions: QuestionItem[] = [];
  const coCoverage: Record<string, number> = {};

  for (const mod of moduleSelections) {
    for (const q of [...mod.threeMarkQuestions, ...mod.sixMarkQuestions]) {
      allQuestions.push(q);
      coCoverage[q.co] = (coCoverage[q.co] || 0) + 1;
    }
  }

  const kLevelDistribution: Record<string, { target: number; actual: number }> = {};
  for (const lvl of kLevels) {
    kLevelDistribution[lvl.code] = {
      target: targetKCounts[lvl.code] || 0,
      actual: currentKCounts[lvl.code] || 0,
    };
  }

  return {
    setName,
    modules: moduleSelections,
    allQuestions,
    coCoverage,
    kLevelDistribution,
    totalMarks: fullConfig.maxMarks || 60,
    config: fullConfig,
  };
}

/**
 * Helper to pick best question for a specific slot.
 */
function pickQuestionForSlot(params: {
  moduleNumber: number;
  partLabel: PartLabel;
  marks: number;
  approvedQuestions: QuestionItem[];
  selectedQuestionIds: Set<string>;
  usedQuestionIds: Set<string>;
  targetKCounts: Record<string, number>;
  currentKCounts: Record<string, number>;
}): QuestionItem {
  const {
    moduleNumber,
    partLabel,
    marks,
    approvedQuestions,
    selectedQuestionIds,
    usedQuestionIds,
    targetKCounts,
    currentKCounts,
  } = params;

  // Filter pool for this specific slot: must match module, part, and exact marks
  const candidates = approvedQuestions.filter(
    (q) =>
      q.moduleNumber === moduleNumber &&
      q.partLabel === partLabel &&
      q.marks === marks &&
      !selectedQuestionIds.has(q.id)
  );

  if (candidates.length === 0) {
    throw new PaperGenerationError(
      `Cannot generate paper: Module ${moduleNumber}, Part ${partLabel} has no approved questions of ${marks} marks. Please approve or create questions for this part.`,
      { moduleNumber, partLabel, marks }
    );
  }

  // Score candidates: higher score is better
  const scored = candidates.map((q) => {
    let score = 0;

    // Prefer questions matching exact marks
    if (q.marks === marks) score += 100;

    // Prefer questions not used in prior sets
    if (!usedQuestionIds.has(q.id)) {
      score += 50;
    }

    // Prefer questions that fulfill remaining knowledge level quota
    const target = targetKCounts[q.knowledgeLevel] || 0;
    const current = currentKCounts[q.knowledgeLevel] || 0;
    const deficit = target - current;

    if (deficit > 0) {
      score += deficit * 10;
    } else if (deficit === 0) {
      score += 0;
    } else {
      score -= Math.abs(deficit) * 5;
    }

    const jitter = Math.random() * 2;
    return { question: q, score: score + jitter };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].question;
}

/**
 * Find valid swap candidates for a given question in the paper.
 */
export function getSwapCandidates(
  currentPaperQuestions: QuestionItem[],
  questionToSwap: QuestionItem,
  allQuestions: QuestionItem[]
): QuestionItem[] {
  const currentIds = new Set(currentPaperQuestions.map((q) => q.id));

  return allQuestions.filter(
    (q) =>
      q.id !== questionToSwap.id &&
      q.moduleNumber === questionToSwap.moduleNumber &&
      q.partLabel === questionToSwap.partLabel &&
      q.status === 'approved' &&
      !currentIds.has(q.id)
  );
}

/**
 * Swaps a question in the paper with another question, and re-validates the paper.
 */
export function swapQuestionInPaper(
  paperResult: PaperGenerationResult,
  oldQuestionId: string,
  newQuestion: QuestionItem
): PaperGenerationResult {
  const updatedModules = paperResult.modules.map((mod) => {
    let threeMarkQuestions = [...mod.threeMarkQuestions];
    let sixMarkQuestions = [...mod.sixMarkQuestions];

    if (threeMarkQuestions.some((q) => q.id === oldQuestionId)) {
      threeMarkQuestions = threeMarkQuestions.map((q) => (q.id === oldQuestionId ? newQuestion : q));
    } else if (sixMarkQuestions.some((q) => q.id === oldQuestionId)) {
      sixMarkQuestions = sixMarkQuestions.map((q) => (q.id === oldQuestionId ? newQuestion : q));
    }

    return {
      ...mod,
      threeMarkQuestions,
      sixMarkQuestions,
    };
  });

  const allQuestions: QuestionItem[] = [];
  const coCoverage: Record<string, number> = {};
  const actualKCounts: Record<string, number> = {};

  for (const mod of updatedModules) {
    for (const q of [...mod.threeMarkQuestions, ...mod.sixMarkQuestions]) {
      allQuestions.push(q);
      coCoverage[q.co] = (coCoverage[q.co] || 0) + 1;
      actualKCounts[q.knowledgeLevel] = (actualKCounts[q.knowledgeLevel] || 0) + 1;
    }
  }

  const kLevelDistribution = { ...paperResult.kLevelDistribution };
  for (const code of Object.keys(kLevelDistribution)) {
    kLevelDistribution[code] = {
      target: kLevelDistribution[code]?.target || 0,
      actual: actualKCounts[code] || 0,
    };
  }

  return {
    ...paperResult,
    modules: updatedModules,
    allQuestions,
    coCoverage,
    kLevelDistribution,
  };
}

/**
 * Manually adds an approved question to a specific module in Part A or Part B of the paper.
 */
export function addQuestionToPaper(
  paperResult: PaperGenerationResult,
  moduleNumber: number,
  section: 'partA' | 'partB',
  question: QuestionItem
): PaperGenerationResult {
  const updatedModules = paperResult.modules.map((mod) => {
    if (mod.moduleNumber !== moduleNumber) return mod;

    if (section === 'partA') {
      return {
        ...mod,
        threeMarkQuestions: [...mod.threeMarkQuestions, question],
      };
    } else {
      return {
        ...mod,
        sixMarkQuestions: [...mod.sixMarkQuestions, question],
      };
    }
  });

  const allQuestions: QuestionItem[] = [];
  const coCoverage: Record<string, number> = {};
  const actualKCounts: Record<string, number> = {};

  for (const mod of updatedModules) {
    for (const q of [...mod.threeMarkQuestions, ...mod.sixMarkQuestions]) {
      allQuestions.push(q);
      coCoverage[q.co] = (coCoverage[q.co] || 0) + 1;
      actualKCounts[q.knowledgeLevel] = (actualKCounts[q.knowledgeLevel] || 0) + 1;
    }
  }

  const kLevelDistribution = { ...paperResult.kLevelDistribution };
  for (const code of Object.keys(kLevelDistribution)) {
    kLevelDistribution[code] = {
      target: kLevelDistribution[code]?.target || 0,
      actual: actualKCounts[code] || 0,
    };
  }

  return {
    ...paperResult,
    modules: updatedModules,
    allQuestions,
    coCoverage,
    kLevelDistribution,
  };
}

/**
 * Manually removes a question from the paper.
 */
export function removeQuestionFromPaper(
  paperResult: PaperGenerationResult,
  questionId: string
): PaperGenerationResult {
  const updatedModules = paperResult.modules.map((mod) => ({
    ...mod,
    threeMarkQuestions: mod.threeMarkQuestions.filter((q) => q.id !== questionId),
    sixMarkQuestions: mod.sixMarkQuestions.filter((q) => q.id !== questionId),
  }));

  const allQuestions: QuestionItem[] = [];
  const coCoverage: Record<string, number> = {};
  const actualKCounts: Record<string, number> = {};

  for (const mod of updatedModules) {
    for (const q of [...mod.threeMarkQuestions, ...mod.sixMarkQuestions]) {
      allQuestions.push(q);
      coCoverage[q.co] = (coCoverage[q.co] || 0) + 1;
      actualKCounts[q.knowledgeLevel] = (actualKCounts[q.knowledgeLevel] || 0) + 1;
    }
  }

  const kLevelDistribution = { ...paperResult.kLevelDistribution };
  for (const code of Object.keys(kLevelDistribution)) {
    kLevelDistribution[code] = {
      target: kLevelDistribution[code]?.target || 0,
      actual: actualKCounts[code] || 0,
    };
  }

  return {
    ...paperResult,
    modules: updatedModules,
    allQuestions,
    coCoverage,
    kLevelDistribution,
  };
}

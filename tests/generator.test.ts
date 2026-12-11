import { describe, it, expect } from 'vitest';
import {
  distributeByLargestRemainder,
  getKLevelTargetCounts,
  validateWeightageSum,
  calculateDistributionComparison,
} from '../src/lib/weightage';
import {
  generateQuestionPaper,
  validatePaperComplementaryRule,
  isValidComplementaryPairing,
  getSwapCandidates,
  swapQuestionInPaper,
  PaperGenerationError,
} from '../src/lib/paperGenerator';
import { KnowledgeLevelCode, PartLabel, QuestionItem, VALID_PART_PAIRINGS } from '../src/types';

describe('Weightage and Largest-Remainder Rounding', () => {
  it('distributes 80 questions with K1=40% and K2=60% exactly', () => {
    const levels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 40 },
      { code: 'K2' as KnowledgeLevelCode, weightage: 60 },
    ];
    const counts = getKLevelTargetCounts(levels, 80);
    expect(counts.K1).toBe(32);
    expect(counts.K2).toBe(48);
    expect(counts.K1 + counts.K2).toBe(80);
  });

  it('distributes 20 questions with non-integer fractions and totals exactly 20', () => {
    // 33.33%, 33.33%, 33.34% of 20 = 6.666, 6.666, 6.668
    const levels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 33.33 },
      { code: 'K2' as KnowledgeLevelCode, weightage: 33.33 },
      { code: 'K3' as KnowledgeLevelCode, weightage: 33.34 },
    ];
    const counts = getKLevelTargetCounts(levels, 20);
    const sum = counts.K1 + counts.K2 + counts.K3;
    expect(sum).toBe(20);
    // Floored values are 6, 6, 6 (sum=18). Two spots to distribute.
    expect([counts.K1, counts.K2, counts.K3].filter((c) => c === 7).length).toBe(2);
    expect([counts.K1, counts.K2, counts.K3].filter((c) => c === 6).length).toBe(1);
  });

  it('distributes 20 questions with uneven split K1=15, K2=25, K3=35, K4=25 and totals 20', () => {
    const levels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 15 },
      { code: 'K2' as KnowledgeLevelCode, weightage: 25 },
      { code: 'K3' as KnowledgeLevelCode, weightage: 35 },
      { code: 'K4' as KnowledgeLevelCode, weightage: 25 },
    ];
    const counts = getKLevelTargetCounts(levels, 20);
    const sum = (counts.K1 || 0) + (counts.K2 || 0) + (counts.K3 || 0) + (counts.K4 || 0);
    expect(sum).toBe(20);
    expect(counts.K1).toBe(3); // 20 * 0.15 = 3
    expect(counts.K2).toBe(5); // 20 * 0.25 = 5
    expect(counts.K3).toBe(7); // 20 * 0.35 = 7
    expect(counts.K4).toBe(5); // 20 * 0.25 = 5
  });

  it('validates weightage sum correctly', () => {
    expect(validateWeightageSum([{ weightage: 40 }, { weightage: 60 }]).isValid).toBe(true);
    expect(validateWeightageSum([{ weightage: 40 }, { weightage: 50 }]).isValid).toBe(false);
    expect(validateWeightageSum([{ weightage: 33.33 }, { weightage: 33.33 }, { weightage: 33.34 }]).isValid).toBe(true);
  });

  it('calculates distribution comparison accurately', () => {
    const kLevels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 40 },
      { code: 'K2' as KnowledgeLevelCode, weightage: 60 },
    ];
    const questions = [
      { knowledgeLevel: 'K1' },
      { knowledgeLevel: 'K1' },
      { knowledgeLevel: 'K2' },
      { knowledgeLevel: 'K2' },
      { knowledgeLevel: 'K2' },
    ]; // 5 questions: 2 K1 (40%), 3 K2 (60%)
    const comp = calculateDistributionComparison(questions, kLevels);
    expect(comp.find((c) => c.code === 'K1')?.actualCount).toBe(2);
    expect(comp.find((c) => c.code === 'K2')?.actualCount).toBe(3);
    expect(comp.find((c) => c.code === 'K1')?.actualPct).toBe(40);
  });
});

describe('Complementary Part-Coverage Rule and Paper Generation', () => {
  // Helper to generate a full mock bank of 80 questions (5 modules, 4 parts, 2x3m + 2x6m = 16 per mod)
  function createMockQuestionBank(kLevels: { code: KnowledgeLevelCode; weightage: number }[]): QuestionItem[] {
    const questions: QuestionItem[] = [];
    const parts: PartLabel[] = ['A', 'B', 'C', 'D'];

    let idCounter = 1;
    for (let mod = 1; mod <= 5; mod++) {
      for (const part of parts) {
        // 2 questions of 3 marks
        for (let i = 0; i < 2; i++) {
          const kLevel = kLevels[(idCounter) % kLevels.length].code;
          questions.push({
            id: `q-${idCounter++}`,
            courseId: 'course-1',
            moduleId: `mod-${mod}`,
            moduleNumber: mod,
            partLabel: part,
            text: `Module ${mod} Part ${part} 3-Mark Question #${i + 1}`,
            marks: 3,
            co: `CO${mod}`,
            knowledgeLevel: kLevel,
            status: 'approved',
            source: 'AI',
          });
        }
        // 2 questions of 6 marks
        for (let i = 0; i < 2; i++) {
          const kLevel = kLevels[(idCounter) % kLevels.length].code;
          questions.push({
            id: `q-${idCounter++}`,
            courseId: 'course-1',
            moduleId: `mod-${mod}`,
            moduleNumber: mod,
            partLabel: part,
            text: `Module ${mod} Part ${part} 6-Mark Question #${i + 1}`,
            marks: 6,
            co: `CO${mod}`,
            knowledgeLevel: kLevel,
            status: 'approved',
            source: 'AI',
          });
        }
      }
    }
    return questions;
  }

  it('verifies that all predefined pairings are valid complementary pairings', () => {
    for (const pairing of VALID_PART_PAIRINGS) {
      expect(isValidComplementaryPairing(pairing)).toBe(true);
    }
  });

  it('generates a paper that covers all 4 parts of every module and satisfies complementary rule', () => {
    const kLevels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 50 },
      { code: 'K2' as KnowledgeLevelCode, weightage: 50 },
    ];
    const questions = createMockQuestionBank(kLevels);

    const paper = generateQuestionPaper({
      setName: 'Set A',
      courseId: 'course-1',
      questions,
      kLevels,
    });

    expect(paper.modules.length).toBe(5);
    expect(paper.allQuestions.length).toBe(20);
    // 60 marks for university OR choice model, 90 for compulsory
    expect(paper.totalMarks).toBe(60);

    const compulsoryPaper = generateQuestionPaper({
      setName: 'Set A Compulsory',
      courseId: 'course-1',
      questions,
      kLevels,
      config: { partBChoiceMode: 'COMPULSORY' },
    });
    expect(compulsoryPaper.totalMarks).toBe(90);

    // Validate using the strict validator
    const validation = validatePaperComplementaryRule(paper.modules);
    expect(validation.isValid).toBe(true);
    expect(validation.errors).toEqual([]);

    // Check each module directly
    for (const mod of paper.modules) {
      const p3 = mod.threeMarkQuestions.map((q) => q.partLabel);
      const p6 = mod.sixMarkQuestions.map((q) => q.partLabel);

      expect(p3.length).toBe(2);
      expect(p6.length).toBe(2);

      // Disjoint
      expect(p3.includes(p6[0])).toBe(false);
      expect(p3.includes(p6[1])).toBe(false);

      // Union must be all four: A, B, C, D
      const coveredParts = new Set([...p3, ...p6]);
      expect(coveredParts.size).toBe(4);
      expect(coveredParts.has('A')).toBe(true);
      expect(coveredParts.has('B')).toBe(true);
      expect(coveredParts.has('C')).toBe(true);
      expect(coveredParts.has('D')).toBe(true);
    }
  });

  it('fails with a descriptive error naming module, part, and marks when approved question is missing', () => {
    const kLevels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 100 },
    ];
    const questions = createMockQuestionBank(kLevels);

    // Remove approved questions for Module 3, Part B, 6 marks
    const strippedQuestions = questions.filter(
      (q) => !(q.moduleNumber === 3 && q.partLabel === 'B' && q.marks === 6)
    );

    // Force module 3 to use pairing where 6 marks uses Part B
    const manualPairings = {
      3: { threeMarks: ['A', 'C'] as [PartLabel, PartLabel], sixMarks: ['B', 'D'] as [PartLabel, PartLabel] },
    };

    expect(() => {
      generateQuestionPaper({
        setName: 'Set A',
        courseId: 'course-1',
        questions: strippedQuestions,
        kLevels,
        manualPairings,
      });
    }).toThrow(PaperGenerationError);

    try {
      generateQuestionPaper({
        setName: 'Set A',
        courseId: 'course-1',
        questions: strippedQuestions,
        kLevels,
        manualPairings,
      });
    } catch (err: any) {
      expect(err.message).toContain('Module 3');
      expect(err.message).toContain('Part B');
      expect(err.message).toContain('6 marks');
      expect(err.moduleNumber).toBe(3);
      expect(err.partLabel).toBe('B');
      expect(err.marks).toBe(6);
    }
  });

  it('supports question swapping while preserving the complementary rule', () => {
    const kLevels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 50 },
      { code: 'K2' as KnowledgeLevelCode, weightage: 50 },
    ];
    const questions = createMockQuestionBank(kLevels);

    const paper = generateQuestionPaper({
      setName: 'Set A',
      courseId: 'course-1',
      questions,
      kLevels,
    });

    const questionToSwap = paper.modules[0].threeMarkQuestions[0];
    const candidates = getSwapCandidates(paper.allQuestions, questionToSwap, questions);

    expect(candidates.length).toBeGreaterThan(0);
    const candidate = candidates[0];
    expect(candidate.moduleNumber).toBe(questionToSwap.moduleNumber);
    expect(candidate.partLabel).toBe(questionToSwap.partLabel);
    expect(candidate.marks).toBe(questionToSwap.marks);

    const updatedPaper = swapQuestionInPaper(paper, questionToSwap.id, candidate);
    const validation = validatePaperComplementaryRule(updatedPaper.modules);
    expect(validation.isValid).toBe(true);

    const swappedFound = updatedPaper.allQuestions.find((q) => q.id === candidate.id);
    expect(swappedFound).toBeDefined();
    const oldFound = updatedPaper.allQuestions.find((q) => q.id === questionToSwap.id);
    expect(oldFound).toBeUndefined();
  });

  it('generates multi-set (Set A, Set B) with minimal question overlap', () => {
    const kLevels = [
      { code: 'K1' as KnowledgeLevelCode, weightage: 50 },
      { code: 'K2' as KnowledgeLevelCode, weightage: 50 },
    ];
    const questions = createMockQuestionBank(kLevels);

    const setA = generateQuestionPaper({
      setName: 'Set A',
      courseId: 'course-1',
      questions,
      kLevels,
    });

    const setAIds = new Set(setA.allQuestions.map((q) => q.id));

    const setB = generateQuestionPaper({
      setName: 'Set B',
      courseId: 'course-1',
      questions,
      kLevels,
      usedQuestionIds: setAIds,
    });

    // In our mock bank each part has 2 questions of 3 marks and 2 of 6 marks.
    // Since Set A took 1 question per slot, Set B should take the second unused question!
    const overlap = setB.allQuestions.filter((q) => setAIds.has(q.id));
    // Overlap should be 0 because we had 2 approved questions per slot!
    expect(overlap.length).toBe(0);
  });
});


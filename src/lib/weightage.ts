import { KnowledgeLevelCode } from '@/types';

export interface WeightItem {
  code: string;
  weightage: number; // percentage (0 to 100)
}

/**
 * Distributes a total count among items according to their percentage weightages
 * using the Largest Remainder Method (Hare-Niemeyer method).
 * Guarantees that the sum of allocated integer counts strictly equals totalCount.
 */
export function distributeByLargestRemainder<T extends { weightage: number; code?: string }>(
  items: T[],
  totalCount: number
): Map<T, number> {
  const result = new Map<T, number>();
  if (items.length === 0 || totalCount <= 0) {
    items.forEach((item) => result.set(item, 0));
    return result;
  }

  const totalWeight = items.reduce((sum, item) => sum + (Number(item.weightage) || 0), 0);
  if (totalWeight <= 0) {
    // If all weights are 0, distribute evenly as much as possible
    const base = Math.floor(totalCount / items.length);
    let remainder = totalCount % items.length;
    items.forEach((item) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder--;
      result.set(item, base + extra);
    });
    return result;
  }

  // Calculate quotas and fractional remainders
  const allocations = items.map((item, index) => {
    const normalizedWeight = (Number(item.weightage) || 0) / totalWeight;
    const exactQuota = totalCount * normalizedWeight;
    const floor = Math.floor(exactQuota);
    const remainder = exactQuota - floor;
    return {
      item,
      index,
      floor,
      remainder,
    };
  });

  const sumFloor = allocations.reduce((sum, a) => sum + a.floor, 0);
  let spotsToDistribute = totalCount - sumFloor;

  // Sort by remainder descending, then stably by index
  allocations.sort((a, b) => {
    if (Math.abs(b.remainder - a.remainder) > 1e-9) {
      return b.remainder - a.remainder;
    }
    return a.index - b.index;
  });

  // Assign floor values + extra 1 to top remaining spots
  for (const alloc of allocations) {
    const extra = spotsToDistribute > 0 ? 1 : 0;
    if (spotsToDistribute > 0) spotsToDistribute--;
    result.set(alloc.item, alloc.floor + extra);
  }

  return result;
}

/**
 * Calculate distribution target counts for specific Knowledge Levels.
 */
export function getKLevelTargetCounts(
  kLevels: { code: KnowledgeLevelCode; weightage: number }[],
  totalQuestions: number
): Record<KnowledgeLevelCode, number> {
  const map = distributeByLargestRemainder(kLevels, totalQuestions);
  const result: Record<string, number> = {};
  for (const [lvl, count] of map.entries()) {
    result[lvl.code] = count;
  }
  return result as Record<KnowledgeLevelCode, number>;
}

/**
 * Validate that knowledge level weights total 100%.
 */
export function validateWeightageSum(levels: { weightage: number }[]): {
  isValid: boolean;
  sum: number;
  diff: number;
} {
  const sum = levels.reduce((acc, l) => acc + (Number(l.weightage) || 0), 0);
  const roundedSum = Math.round(sum * 100) / 100;
  const isValid = Math.abs(roundedSum - 100) < 0.01;
  const diff = Math.round((100 - roundedSum) * 100) / 100;

  return { isValid, sum: roundedSum, diff };
}

/**
 * Compare actual vs target distribution for given questions and knowledge levels.
 */
export function calculateDistributionComparison(
  questions: { knowledgeLevel: string }[],
  kLevels: { code: KnowledgeLevelCode; weightage: number }[]
) {
  const total = questions.length;
  const targetCounts = getKLevelTargetCounts(kLevels, total);

  const actualCounts: Record<string, number> = {};
  for (const lvl of kLevels) {
    actualCounts[lvl.code] = 0;
  }

  for (const q of questions) {
    if (actualCounts[q.knowledgeLevel] !== undefined) {
      actualCounts[q.knowledgeLevel]++;
    } else {
      actualCounts[q.knowledgeLevel] = 1;
    }
  }

  return kLevels.map((lvl) => {
    const actual = actualCounts[lvl.code] || 0;
    const target = targetCounts[lvl.code] || 0;
    const actualPct = total > 0 ? Math.round((actual / total) * 1000) / 10 : 0;
    return {
      code: lvl.code,
      weightage: lvl.weightage,
      targetCount: target,
      actualCount: actual,
      targetPct: lvl.weightage,
      actualPct,
      diffCount: actual - target,
    };
  });
}


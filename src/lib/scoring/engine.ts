import type { AuditCategoryId, AuditIssueItem, CategoryScore } from '../../types/seo.ts';

export const CATEGORY_DEFINITIONS: Array<{
  id: AuditCategoryId;
  name: string;
  weightPercentage: number;
}> = [
  { id: 'technical', name: 'Technical SEO', weightPercentage: 30 },
  { id: 'onpage', name: 'On-Page SEO', weightPercentage: 30 },
  { id: 'indexability', name: 'Indexability', weightPercentage: 20 },
  { id: 'images_links', name: 'Images & Links', weightPercentage: 10 },
  { id: 'structured_social', name: 'Structured Data & Social', weightPercentage: 10 },
];

function statusFactor(status: AuditIssueItem['status']): number | null {
  switch (status) {
    case 'pass':
      return 1;
    case 'partial':
      return 0.5;
    case 'fail':
      return 0;
    case 'not_applicable':
    case 'unable_to_verify':
      return null;
  }
}

export function calculateSeoScores(issues: AuditIssueItem[]): {
  overallScore: number;
  categories: CategoryScore[];
  scoringFormulaExplanation: string;
} {
  const categories: CategoryScore[] = CATEGORY_DEFINITIONS.map((def) => {
    const catIssues = issues.filter((i) => i.category === def.id);
    let earnedWeight = 0;
    let totalVerifiableWeight = 0;
    let passed = 0;
    let partial = 0;
    let failed = 0;
    let unverified = 0;
    let notApplicable = 0;

    for (const item of catIssues) {
      if (item.status === 'pass') passed++;
      else if (item.status === 'partial') partial++;
      else if (item.status === 'fail') failed++;
      else if (item.status === 'unable_to_verify') unverified++;
      else if (item.status === 'not_applicable') notApplicable++;

      const factor = statusFactor(item.status);
      if (factor !== null && item.weight > 0) {
        totalVerifiableWeight += item.weight;
        earnedWeight += item.weight * factor;
      }
    }

    const score =
      totalVerifiableWeight > 0 ? Math.round((earnedWeight / totalVerifiableWeight) * 100) : null;

    const calculationExplanation =
      score !== null
        ? `${passed} passed, ${partial} partial, ${failed} failed across ${totalVerifiableWeight} verifiable weight points (${unverified} unverified excluded).`
        : 'No verifiable checks completed in this category.';

    return {
      id: def.id,
      name: def.name,
      weightPercentage: def.weightPercentage,
      score,
      passed,
      partial,
      failed,
      unverified,
      notApplicable,
      calculationExplanation,
    };
  });

  let activeWeightSum = 0;
  let weightedEarned = 0;

  for (const cat of categories) {
    if (cat.score !== null) {
      activeWeightSum += cat.weightPercentage;
      weightedEarned += cat.score * cat.weightPercentage;
    }
  }

  const overallScore = activeWeightSum > 0 ? Math.round(weightedEarned / activeWeightSum) : 0;

  const scoringFormulaExplanation =
    'Weighted average across 5 verifiable audit pillars: Technical SEO (30%), On-Page SEO (30%), Indexability (20%), Images & Links (10%), and Structured Data & Social Metadata (10%). Checks marked as Unable to Verify or Not Applicable are excluded from the denominator so unverified items never distort your score.';

  return {
    overallScore,
    categories,
    scoringFormulaExplanation,
  };
}

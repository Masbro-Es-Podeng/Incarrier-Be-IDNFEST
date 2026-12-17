import { roundTo } from "../riasec/scorer.js";

export const RECOMMENDATION_ALGORITHM_VERSION = "rec-v1";

const WEIGHT_KEYS = [
  "riasec",
  "interests",
  "target_role",
  "skills",
  "education",
  "practice",
  "locale"
] as const;
export type RecommendationWeightKey = (typeof WEIGHT_KEYS)[number];

export const DEFAULT_RECOMMENDATION_WEIGHTS: Record<RecommendationWeightKey, number> = {
  riasec: 0.4,
  interests: 0.2,
  target_role: 0.15,
  skills: 0.1,
  education: 0.05,
  practice: 0.05,
  locale: 0.05
};

export const RECOMMENDATION_WEIGHT_KEYS = WEIGHT_KEYS;

export type RecommendationCareerInput = {
  id: string;
  slug: string;
  title: string;
  field: string;
  description: string;
  tasks: string[];
  fieldTags: string[];
  riasecTags: Record<string, number>;
  educationPaths: string[];
  experienceLevels: string[];
  locale: string;
  requiredSkillSlugs: string[];
};

export type RecommendationSignals = {
  riasecScores: Record<string, number> | null;
  riasecTopCode: string | null;
  fieldOfInterest: string[];
  targetRole: string | null;
  careerGoals: string | null;
  educationContext: string | null;
  interests: string[];
  preferredFields: string[];
  preferredLocale: string | null;
  skillSignals: Array<{
    skillSlug: string;
    status?: string | null;
    selfRating: number | null;
  }>;
  practiceCareers: Array<{ careerSlug: string | null; targetRole: string }>;
  weights: Record<string, number> | null;
};

export type FactorAssessment = {
  score: number | null;
  weight: number;
  applied: boolean;
};

export type RecommendationResultItem = {
  career: RecommendationCareerInput;
  relevance_score: number;
  reason_codes: string[];
  factors: Record<string, FactorAssessment>;
  unknowns: string[];
  known_weight_sum: number;
  scores_are_exploratory: true;
};

const STOPWORDS = new Set([
  "dan",
  "atau",
  "yang",
  "untuk",
  "dengan",
  "dari",
  "pada",
  "dalam",
  "saya",
  "ingin",
  "menjadi",
  "adalah",
  "sebagai",
  "akan",
  "bisa",
  "dapat",
  "lebih",
  "serta",
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "into",
  "have",
  "want",
  "become",
  "role",
  "kerja",
  "pekerjaan",
  "karier",
  "karir"
]);

export function tokenize(input: string | null | undefined): string[] {
  if (!input) return [];
  return input
    .toLowerCase()
    .split(/[^a-z0-9+#]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));
}

function tokenOverlap(userTokens: Set<string>, targetTokens: string[]): number | null {
  if (userTokens.size === 0) return null;
  const targetSet = new Set(targetTokens);
  let matches = 0;
  for (const token of userTokens) {
    if (targetSet.has(token)) matches += 1;
  }
  if (matches === 0) return 0;
  return roundTo(Math.min(1, matches / Math.min(userTokens.size, 4)), 4);
}

function careerTextTokens(career: RecommendationCareerInput): string[] {
  return [
    ...tokenize(career.title),
    ...tokenize(career.field),
    ...career.fieldTags.flatMap((tag) => tokenize(tag)),
    ...career.tasks.flatMap((task) => tokenize(task))
  ];
}

function riasecFit(
  riasecScores: Record<string, number> | null,
  careerTags: Record<string, number>
): number | null {
  if (!riasecScores) return null;
  const dimensions = ["R", "I", "A", "S", "E", "C"];
  let dot = 0;
  let userNorm = 0;
  let careerNorm = 0;
  for (const dimension of dimensions) {
    const u = riasecScores[dimension] ?? 0;
    const c = careerTags[dimension] ?? 0;
    dot += u * c;
    userNorm += u * u;
    careerNorm += c * c;
  }
  if (userNorm === 0 || careerNorm === 0) return 0;
  return roundTo(Math.min(1, dot / (Math.sqrt(userNorm) * Math.sqrt(careerNorm))), 4);
}

function skillFit(
  requiredSkillSlugs: string[],
  skillSignals: RecommendationSignals["skillSignals"]
): number | null {
  if (requiredSkillSlugs.length === 0) return null;
  const signalBySlug = new Map(skillSignals.map((signal) => [signal.skillSlug, signal]));
  const known: number[] = [];
  for (const slug of requiredSkillSlugs) {
    const signal = signalBySlug.get(slug);
    if (!signal) continue;
    if (signal.selfRating !== null && signal.selfRating >= 1 && signal.selfRating <= 5) {
      known.push(signal.selfRating / 5);
    } else if (signal.status === "done") {
      known.push(1);
    } else if (signal.status === "learning") {
      known.push(0.6);
    } else {
      known.push(0.2);
    }
  }
  if (known.length === 0) return null;
  return roundTo(known.reduce((sum, value) => sum + value, 0) / known.length, 4);
}

function practiceFit(
  career: RecommendationCareerInput,
  practiceCareers: RecommendationSignals["practiceCareers"]
): number | null {
  if (practiceCareers.length === 0) return null;
  const titleTokens = new Set([...tokenize(career.title), ...tokenize(career.field)]);
  let matches = 0;
  for (const practice of practiceCareers) {
    if (practice.careerSlug === career.slug) {
      matches += 1;
      continue;
    }
    const roleTokens = tokenize(practice.targetRole);
    if (roleTokens.some((token) => titleTokens.has(token))) matches += 1;
  }
  if (matches === 0) return 0;
  return roundTo(1 - 1 / (1 + matches), 4);
}

export function normalizeWeights(
  weights: Record<string, number> | null
): Record<RecommendationWeightKey, number> {
  const merged = { ...DEFAULT_RECOMMENDATION_WEIGHTS };
  if (weights) {
    for (const key of WEIGHT_KEYS) {
      const value = weights[key];
      if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
        merged[key] = value;
      }
    }
  }
  return merged;
}

export function scoreCareers(
  careers: RecommendationCareerInput[],
  signals: RecommendationSignals,
  options: { limit?: number } = {}
): RecommendationResultItem[] {
  const weights = normalizeWeights(signals.weights);
  const interestTokens = new Set(
    [...signals.fieldOfInterest, ...signals.interests].flatMap((item) => tokenize(item))
  );
  const targetTokens = new Set([
    ...tokenize(signals.targetRole),
    ...tokenize(signals.careerGoals)
  ]);
  const educationTokens = new Set(tokenize(signals.educationContext));
  const preferredLocale = signals.preferredLocale;

  const results: RecommendationResultItem[] = careers.map((career) => {
    const targetText = careerTextTokens(career);
    const targetFieldText = [
      ...tokenize(career.field),
      ...career.fieldTags.flatMap((tag) => tokenize(tag))
    ];

    const scores: Record<RecommendationWeightKey, number | null> = {
      riasec: riasecFit(signals.riasecScores, career.riasecTags),
      interests: tokenOverlap(interestTokens, [...targetFieldText, ...tokenize(career.title)]),
      target_role: tokenOverlap(targetTokens, targetText),
      skills: skillFit(career.requiredSkillSlugs, signals.skillSignals),
      education: tokenOverlap(educationTokens, [
        ...career.educationPaths.flatMap((path) => tokenize(path)),
        ...targetFieldText,
        ...tokenize(career.title)
      ]),
      practice: practiceFit(career, signals.practiceCareers),
      locale: preferredLocale ? (career.locale === preferredLocale ? 1 : 0.4) : null
    };

    const factors: Record<string, FactorAssessment> = {};
    const unknowns: string[] = [];
    let weightedSum = 0;
    let weightSum = 0;

    for (const key of WEIGHT_KEYS) {
      const weight = weights[key];
      const score = scores[key];
      const applied = score !== null && weight > 0;
      factors[key] = { score, weight, applied };
      if (score === null) {
        unknowns.push(key);
      } else if (applied) {
        weightedSum += score * weight;
        weightSum += weight;
      }
    }

    const combined = weightSum > 0 ? weightedSum / weightSum : 0;
    const relevance_score = roundTo(combined * 100, 2);

    const reason_codes: string[] = ["EXPLORATORY_RECOMMENDATION", "CATALOG_TEAM_CURATED"];
    if (weightSum === 0) reason_codes.push("INSUFFICIENT_SIGNALS");
    const riasecScore = scores.riasec;
    if (riasecScore !== null) {
      if (riasecScore >= 0.85) reason_codes.push("RIASEC_STRONG_FIT");
      else if (riasecScore >= 0.6) reason_codes.push("RIASEC_MATCH");
      if (signals.riasecTopCode) {
        const topLetters = new Set(signals.riasecTopCode.split(""));
        const careerTop = Object.entries(career.riasecTags)
          .sort((a, b) => b[1] - a[1])[0]?.[0];
        if (careerTop && topLetters.has(careerTop)) {
          reason_codes.push("RIASEC_TOP_INTEREST");
        }
      }
    }
    if ((scores.interests ?? 0) >= 0.5) reason_codes.push("INTEREST_MATCH");
    if ((scores.target_role ?? 0) >= 0.5) reason_codes.push("TARGET_ROLE_MATCH");
    if ((scores.skills ?? 0) >= 0.6) reason_codes.push("SKILLS_PROGRESS");
    if ((scores.education ?? 0) >= 0.5) reason_codes.push("EDUCATION_MATCH");
    if ((scores.practice ?? 0) > 0) reason_codes.push("PRACTICE_HISTORY");
    if (scores.locale === 1) reason_codes.push("LOCALE_MATCH");
    if (unknowns.includes("skills")) reason_codes.push("SKILLS_UNKNOWN");
    if (unknowns.includes("practice")) reason_codes.push("PRACTICE_HISTORY_UNKNOWN");

    return {
      career,
      relevance_score,
      reason_codes,
      factors,
      unknowns,
      known_weight_sum: roundTo(weightSum, 4),
      scores_are_exploratory: true
    };
  });

  results.sort((a, b) => {
    if (b.relevance_score !== a.relevance_score) return b.relevance_score - a.relevance_score;
    return a.career.title.localeCompare(b.career.title);
  });

  return options.limit ? results.slice(0, options.limit) : results;
}

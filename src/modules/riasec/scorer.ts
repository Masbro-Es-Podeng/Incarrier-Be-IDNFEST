export const RIASEC_DIMENSIONS = ["R", "I", "A", "S", "E", "C"] as const;
export type RiasecDimension = (typeof RIASEC_DIMENSIONS)[number];

export type RiasecItemInput = {
  id: string;
  itemOrder: number;
  dimension: RiasecDimension;
  reverseScored: boolean;
  active: boolean;
};

export type RiasecScale = {
  min: number;
  max: number;
};

export type RiasecScore = {
  raw: number;
  max_raw: number;
  normalized: number;
  item_count: number;
};

export type RiasecTieIndicatorsResult = {
  top_dimensions: RiasecDimension[];
  tied_top: RiasecDimension[];
  near_ties: Array<{ dimensions: [RiasecDimension, RiasecDimension]; difference: number }>;
  proximity_threshold: number;
};

export type RiasecScoringResult = {
  scores: Record<RiasecDimension, RiasecScore>;
  top_code: string;
  tie_indicators: RiasecTieIndicatorsResult;
};

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function computeRiasecScores(
  items: RiasecItemInput[],
  answers: Record<string, number>,
  scale: RiasecScale,
  options: { proximityThreshold?: number } = {}
): RiasecScoringResult {
  if (scale.max <= scale.min) {
    throw new Error("RIASEC scale max must be greater than min.");
  }
  const threshold = options.proximityThreshold ?? 0.05;
  const activeItems = items.filter((item) => item.active);
  const buckets = new Map<RiasecDimension, { raw: number; maxRaw: number; count: number }>();
  for (const dimension of RIASEC_DIMENSIONS) {
    buckets.set(dimension, { raw: 0, maxRaw: 0, count: 0 });
  }

  for (const item of activeItems) {
    const answer = answers[item.id];
    if (answer === undefined || !Number.isInteger(answer) || answer < scale.min || answer > scale.max) {
      throw new Error(`Missing or invalid answer for item ${item.id}.`);
    }
    const bucket = buckets.get(item.dimension);
    if (!bucket) continue;
    const scored = item.reverseScored ? scale.min + scale.max - answer : answer;
    bucket.raw += scored;
    bucket.maxRaw += scale.max;
    bucket.count += 1;
  }

  const scores = {} as Record<RiasecDimension, RiasecScore>;
  for (const dimension of RIASEC_DIMENSIONS) {
    const bucket = buckets.get(dimension)!;
    const normalized = bucket.maxRaw > 0 ? roundTo(bucket.raw / bucket.maxRaw, 4) : 0;
    scores[dimension] = {
      raw: bucket.raw,
      max_raw: bucket.maxRaw,
      normalized,
      item_count: bucket.count
    };
  }

  const ordered = RIASEC_DIMENSIONS.map((dimension, index) => ({
    dimension,
    index,
    normalized: scores[dimension].normalized
  })).sort((a, b) => {
    if (b.normalized !== a.normalized) return b.normalized - a.normalized;
    return a.index - b.index;
  });

  const top_dimensions = ordered.slice(0, 3).map((entry) => entry.dimension);
  const maxNormalized = ordered[0]?.normalized ?? 0;
  const tiedTopAll = ordered
    .filter((entry) => Math.abs(entry.normalized - maxNormalized) < 1e-9)
    .map((entry) => entry.dimension);
  const tied_top = tiedTopAll.length > 1 ? tiedTopAll : [];

  const near_ties: RiasecTieIndicatorsResult["near_ties"] = [];
  for (let i = 0; i < ordered.length - 1; i += 1) {
    const current = ordered[i]!;
    const next = ordered[i + 1]!;
    const difference = roundTo(current.normalized - next.normalized, 4);
    if (difference > 0 && difference <= threshold + 1e-9) {
      near_ties.push({ dimensions: [current.dimension, next.dimension], difference });
    }
  }

  return {
    scores,
    top_code: top_dimensions.join(""),
    tie_indicators: {
      top_dimensions,
      tied_top,
      near_ties,
      proximity_threshold: threshold
    }
  };
}

export function validateRiasecAnswers(
  items: RiasecItemInput[],
  answers: Record<string, number>,
  scale: RiasecScale,
  options: { requireComplete: boolean }
): { missingItems: RiasecItemInput[]; invalidEntries: Array<{ item_id: string; value: unknown }> } {
  const activeItems = items.filter((item) => item.active);
  const itemIds = new Set(activeItems.map((item) => item.id));
  const invalidEntries: Array<{ item_id: string; value: unknown }> = [];
  for (const [itemId, value] of Object.entries(answers)) {
    if (!itemIds.has(itemId)) continue;
    if (!Number.isInteger(value) || value < scale.min || value > scale.max) {
      invalidEntries.push({ item_id: itemId, value });
    }
  }
  const missingItems = options.requireComplete
    ? activeItems.filter((item) => {
        const value = answers[item.id];
        return value === undefined || !Number.isInteger(value);
      })
    : [];
  return { missingItems, invalidEntries };
}

export const EXPLORATORY_DISCLAIMER =
  "Hasil asesmen ini bersifat eksploratif untuk membantu memahami minat, bukan ukuran kompetensi, bukan diagnosis psikologis, dan bukan jaminan peluang kerja.";

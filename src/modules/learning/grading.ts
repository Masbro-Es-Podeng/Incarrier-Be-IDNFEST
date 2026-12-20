import type {
  Activity,
  CompareAnswersActivity,
  BuildAnswerActivity,
  ScoredOption
} from "../../content/learning/index.js";
import { AppError } from "../../lib/errors.js";

export type ActivityResponseInput = Record<string, unknown>;

export type GradedAttempt = {
  /** Respons yang sudah dinormalisasi untuk disimpan di database. */
  response: Record<string, unknown>;
  score: number | null;
  maxScore: number | null;
  isCorrect: boolean | null;
  /** Tampilan hasil yang aman dikirim setelah submit. */
  result: Record<string, unknown>;
};

function invalid(message: string, details?: Record<string, unknown>): never {
  throw new AppError(
    "VALIDATION_ERROR",
    400,
    message,
    details !== undefined ? { details } : {}
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function readOptionId(
  options: Array<{ id: string }>,
  response: ActivityResponseInput
): string {
  const optionId = response.option_id;
  if (typeof optionId !== "string" || optionId.length === 0) {
    invalid("Field 'option_id' wajib berupa string.", { field: "option_id" });
  }
  if (!options.some((option) => option.id === optionId)) {
    invalid("Opsi yang dipilih tidak dikenal.", { field: "option_id" });
  }
  return optionId;
}

type ScoredActivity =
  | Extract<Activity, { type: "what_would_you_say" }>
  | Extract<Activity, { type: "scenario_challenge" }>;

function gradeScored(
  activity: ScoredActivity,
  selectedId: string
): GradedAttempt {
  const selected = activity.options.find((option) => option.id === selectedId);
  if (!selected) invalid("Opsi yang dipilih tidak dikenal.", { field: "option_id" });
  const score = clampScore(selected.score);
  const isCorrect = score === 100;
  const options = activity.options.map((option: ScoredOption) => ({
    id: option.id,
    text: option.text,
    score: option.score,
    feedback: option.feedback,
    consequence: option.consequence,
    selected: option.id === selectedId,
    is_best: option.score === 100
  }));
  return {
    response: { option_id: selectedId },
    score,
    maxScore: 100,
    isCorrect,
    result: {
      activity_key: activity.key,
      activity_type: activity.type,
      scored: true,
      is_correct: isCorrect,
      score,
      max_score: activity.maxScore,
      selected_option_id: selectedId,
      options,
      explanation: activity.explanation
    }
  };
}

export function validateAndGradeResponse(
  activity: Activity,
  rawResponse: unknown
): GradedAttempt {
  if (!isRecord(rawResponse)) {
    invalid("Field 'response' harus berupa objek.", { field: "response" });
  }
  const response = rawResponse;

  switch (activity.type) {
    case "choose_best": {
      const optionId = readOptionId(activity.options, response);
      const isCorrect = optionId === activity.correctOptionId;
      const score = isCorrect ? 100 : 0;
      return {
        response: { option_id: optionId },
        score,
        maxScore: 100,
        isCorrect,
        result: {
          activity_key: activity.key,
          activity_type: activity.type,
          scored: true,
          is_correct: isCorrect,
          score,
          max_score: activity.maxScore,
          selected_option_id: optionId,
          correct_option_id: activity.correctOptionId,
          options: activity.options.map((option) => ({
            id: option.id,
            text: option.text,
            feedback: option.feedback,
            selected: option.id === optionId,
            is_correct: option.id === activity.correctOptionId
          }))
        }
      };
    }

    case "spot_mistake": {
      const rawIds = response.option_ids;
      if (
        !Array.isArray(rawIds) ||
        rawIds.length === 0 ||
        !rawIds.every((id): id is string => typeof id === "string")
      ) {
        invalid("Field 'option_ids' harus berupa daftar minimal satu opsi.", {
          field: "option_ids"
        });
      }
      const selectedIds = [...new Set(rawIds)];
      if (selectedIds.length !== rawIds.length) {
        invalid("Opsi yang dipilih tidak boleh duplikat.", { field: "option_ids" });
      }
      for (const id of selectedIds) {
        if (!activity.options.some((option) => option.id === id)) {
          invalid("Opsi yang dipilih tidak dikenal.", { field: "option_ids" });
        }
      }
      const correctSet = new Set(activity.correctOptionIds);
      const selectedSet = new Set(selectedIds);
      const truePositives = selectedIds.filter((id) => correctSet.has(id)).length;
      const falsePositives = selectedIds.filter((id) => !correctSet.has(id)).length;
      const isCorrect =
        selectedSet.size === correctSet.size &&
        [...correctSet].every((id) => selectedSet.has(id));
      const score = isCorrect
        ? 100
        : clampScore(
            Math.round(
              (100 * (truePositives - falsePositives)) / activity.correctOptionIds.length
            )
          );
      return {
        response: { option_ids: selectedIds },
        score,
        maxScore: 100,
        isCorrect,
        result: {
          activity_key: activity.key,
          activity_type: activity.type,
          scored: true,
          is_correct: isCorrect,
          score,
          max_score: activity.maxScore,
          selected_option_ids: selectedIds,
          correct_option_ids: [...activity.correctOptionIds],
          scoring_rule:
            "Skor dihitung dari jumlah kesalahan yang tepat ditandai dikurangi kesalahan yang salah ditandai, dibagi jumlah kesalahan sebenarnya. Pilih tepat semuanya untuk skor 100.",
          options: activity.options.map((option) => ({
            id: option.id,
            text: option.text,
            feedback: option.feedback,
            selected: selectedSet.has(option.id),
            is_correct: correctSet.has(option.id)
          }))
        }
      };
    }

    case "build_answer": {
      return gradeBuildAnswer(activity, response);
    }

    case "compare_answers": {
      return gradeCompareAnswers(activity, response);
    }

    case "what_would_you_say":
    case "scenario_challenge": {
      const optionId = readOptionId(activity.options, response);
      return gradeScored(activity, optionId);
    }

    case "independent_practice": {
      const text = response.text;
      if (typeof text !== "string") {
        invalid("Field 'text' wajib berisi jawabanmu.", { field: "text" });
      }
      const trimmed = text.trim();
      if (trimmed.length < activity.minChars) {
        invalid(
          `Jawaban terlalu pendek. Tulis minimal ${activity.minChars} karakter agar latihan benar-benar terkerjakan.`,
          { field: "text", min_chars: activity.minChars, current_chars: trimmed.length }
        );
      }
      if (trimmed.length > 8000) {
        invalid("Jawaban terlalu panjang (maksimal 8000 karakter).", { field: "text" });
      }
      return {
        response: { text: trimmed },
        score: null,
        maxScore: null,
        isCorrect: null,
        result: {
          activity_key: activity.key,
          activity_type: activity.type,
          scored: false,
          is_correct: null,
          score: null,
          max_score: null,
          grading: "self_review",
          note: "Latihan mandiri tidak diberi skor otomatis. Gunakan rubrik dan contoh jawaban untuk menilai jawabanmu sendiri secara jujur.",
          submitted_text: trimmed,
          rubric: activity.rubric.map((item) => ({
            criterion: item.criterion,
            guidance: item.guidance
          })),
          model_answer: activity.modelAnswer
        }
      };
    }

    case "reflection": {
      const rawAnswers = response.answers;
      if (!isRecord(rawAnswers)) {
        invalid("Field 'answers' harus berupa objek berisi jawaban tiap pertanyaan.", {
          field: "answers"
        });
      }
      const knownKeys = new Set(activity.questions.map((question) => question.key));
      for (const key of Object.keys(rawAnswers)) {
        if (!knownKeys.has(key)) {
          invalid("Pertanyaan refleksi tidak dikenal.", { field: "answers", question_key: key });
        }
      }
      const normalizedAnswers: Record<string, string> = {};
      const answerViews: Array<{ question_key: string; question: string; answer: string }> = [];
      for (const question of activity.questions) {
        const value = rawAnswers[question.key];
        if (typeof value !== "string") {
          invalid("Semua pertanyaan refleksi wajib dijawab.", {
            field: "answers",
            question_key: question.key
          });
        }
        const trimmed = value.trim();
        if (trimmed.length < activity.minChars) {
          invalid(
            `Jawaban refleksi terlalu pendek. Tulis minimal ${activity.minChars} karakter untuk setiap pertanyaan.`,
            {
              field: "answers",
              question_key: question.key,
              min_chars: activity.minChars,
              current_chars: trimmed.length
            }
          );
        }
        if (trimmed.length > 4000) {
          invalid("Jawaban refleksi terlalu panjang (maksimal 4000 karakter per pertanyaan).", {
            field: "answers",
            question_key: question.key
          });
        }
        normalizedAnswers[question.key] = trimmed;
        answerViews.push({
          question_key: question.key,
          question: question.text,
          answer: trimmed
        });
      }
      return {
        response: { answers: normalizedAnswers },
        score: null,
        maxScore: null,
        isCorrect: null,
        result: {
          activity_key: activity.key,
          activity_type: activity.type,
          scored: false,
          is_correct: null,
          score: null,
          max_score: null,
          grading: "not_scored",
          note: "Refleksi dicatat untuk dirimu sendiri dan tidak dinilai secara otomatis.",
          answers: answerViews
        }
      };
    }
  }
}

function gradeBuildAnswer(
  activity: BuildAnswerActivity,
  response: ActivityResponseInput
): GradedAttempt {
  const rawOrder = response.order;
  if (!Array.isArray(rawOrder) || !rawOrder.every((id): id is string => typeof id === "string")) {
    invalid("Field 'order' harus berupa daftar id bagian.", { field: "order" });
  }
  const partIds = activity.parts.map((part) => part.id);
  const uniqueOrder = new Set(rawOrder);
  if (
    rawOrder.length !== partIds.length ||
    uniqueOrder.size !== partIds.length ||
    !partIds.every((id) => uniqueOrder.has(id))
  ) {
    invalid("Daftar urutan harus memuat setiap bagian tepat satu kali.", { field: "order" });
  }
  const partById = new Map(activity.parts.map((part) => [part.id, part]));
  const submittedPositions = new Map(rawOrder.map((id, index) => [id, index]));
  let matches = 0;
  const parts = activity.correctOrder.map((id, correctIndex) => {
    const submittedIndex = submittedPositions.get(id) ?? -1;
    const positionCorrect = submittedIndex === correctIndex;
    if (positionCorrect) matches += 1;
    return {
      id,
      text: partById.get(id)?.text ?? "",
      submitted_position: submittedIndex + 1,
      correct_position: correctIndex + 1,
      position_correct: positionCorrect
    };
  });
  const isCorrect = matches === activity.correctOrder.length;
  const score = Math.round((100 * matches) / activity.correctOrder.length);
  return {
    response: { order: [...rawOrder] },
    score,
    maxScore: 100,
    isCorrect,
    result: {
      activity_key: activity.key,
      activity_type: activity.type,
      scored: true,
      is_correct: isCorrect,
      score,
      max_score: activity.maxScore,
      submitted_order: [...rawOrder],
      correct_order: [...activity.correctOrder],
      scoring_rule: "Skor dihitung dari jumlah posisi yang benar dibagi jumlah bagian.",
      parts,
      explanation: activity.explanation
    }
  };
}

function gradeCompareAnswers(
  activity: CompareAnswersActivity,
  response: ActivityResponseInput
): GradedAttempt {
  const optionId = readOptionId(activity.answers, response);
  const isCorrect = optionId === activity.betterOptionId;
  const score = isCorrect ? 100 : 0;
  return {
    response: { option_id: optionId },
    score,
    maxScore: 100,
    isCorrect,
    result: {
      activity_key: activity.key,
      activity_type: activity.type,
      scored: true,
      is_correct: isCorrect,
      score,
      max_score: activity.maxScore,
      selected_option_id: optionId,
      better_option_id: activity.betterOptionId,
      criteria: [...activity.criteria],
      answers: activity.answers.map((answer) => ({
        id: answer.id,
        text: answer.text,
        analysis: answer.analysis,
        selected: answer.id === optionId,
        is_better: answer.id === activity.betterOptionId
      })),
      explanation: activity.explanation
    }
  };
}

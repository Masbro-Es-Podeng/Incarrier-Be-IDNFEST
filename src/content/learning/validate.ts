import { ACTIVITY_TYPES, isObjectiveActivity } from "./types.js";
import type { Activity, LessonContent, WorldContent } from "./types.js";

export type ContentValidationResult = {
  ok: boolean;
  errors: string[];
  stats: {
    worlds: number;
    lessons: number;
    activities: number;
    objectiveActivities: number;
    subjectiveActivities: number;
    activityTypesUsed: string[];
  };
};

const LESSON_KEY_PATTERN = /^[a-z0-9-]+-l\d{2}$/;
const ACTIVITY_KEY_PATTERN = /^[a-z0-9-]+-l\d{2}-a\d+$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function hasDuplicates(values: string[]): boolean {
  return new Set(values).size !== values.length;
}

function validateActivityBase(activity: Activity, errors: string[]): void {
  const where = `activity ${activity.key ?? "(tanpa key)"}`;
  if (!isNonEmptyString(activity.key) || !ACTIVITY_KEY_PATTERN.test(activity.key)) {
    errors.push(`${where}: key harus mengikuti pola <world>-lNN-aN.`);
  }
  if (!isNonEmptyString(activity.instruction)) {
    errors.push(`${where}: instruction wajib diisi.`);
  }
  if (!(ACTIVITY_TYPES as readonly string[]).includes(activity.type)) {
    errors.push(`${where}: tipe aktivitas tidak dikenal (${String(activity.type)}).`);
  }
  if (activity.required !== true) {
    errors.push(`${where}: required harus true.`);
  }
  if (activity.scenario !== undefined && !isNonEmptyString(activity.scenario)) {
    errors.push(`${where}: scenario tidak boleh string kosong.`);
  }
  if (activity.question !== undefined && !isNonEmptyString(activity.question)) {
    errors.push(`${where}: question tidak boleh string kosong.`);
  }

  const isObjective =
    activity.type !== "independent_practice" && activity.type !== "reflection";
  if (isObjective && activity.maxScore !== 100) {
    errors.push(`${where}: maxScore harus 100 untuk aktivitas objektif.`);
  }
}

function validateActivity(activity: Activity, errors: string[]): void {
  validateActivityBase(activity, errors);
  const where = `activity ${activity.key}`;

  switch (activity.type) {
    case "choose_best": {
      if (activity.options.length < 2) errors.push(`${where}: minimal 2 opsi.`);
      const ids = activity.options.map((o) => o.id);
      if (hasDuplicates(ids)) errors.push(`${where}: id opsi duplikat.`);
      if (!ids.includes(activity.correctOptionId)) {
        errors.push(`${where}: correctOptionId tidak ada di opsi.`);
      }
      for (const option of activity.options) {
        if (!isNonEmptyString(option.text)) errors.push(`${where}: teks opsi ${option.id} kosong.`);
        if (!isNonEmptyString(option.feedback)) {
          errors.push(`${where}: feedback opsi ${option.id} kosong.`);
        }
      }
      break;
    }
    case "spot_mistake": {
      if (activity.options.length < 2) errors.push(`${where}: minimal 2 opsi.`);
      const ids = activity.options.map((o) => o.id);
      if (hasDuplicates(ids)) errors.push(`${where}: id opsi duplikat.`);
      if (activity.correctOptionIds.length === 0) {
        errors.push(`${where}: correctOptionIds tidak boleh kosong.`);
      }
      if (hasDuplicates(activity.correctOptionIds)) {
        errors.push(`${where}: correctOptionIds duplikat.`);
      }
      for (const id of activity.correctOptionIds) {
        if (!ids.includes(id)) errors.push(`${where}: correctOptionIds memuat id tak dikenal (${id}).`);
      }
      if (activity.correctOptionIds.length === activity.options.length) {
        errors.push(`${where}: semua opsi ditandai benar; tidak ada pengecoh.`);
      }
      for (const option of activity.options) {
        if (!isNonEmptyString(option.text)) errors.push(`${where}: teks opsi ${option.id} kosong.`);
        if (!isNonEmptyString(option.feedback)) {
          errors.push(`${where}: feedback opsi ${option.id} kosong.`);
        }
      }
      break;
    }
    case "build_answer": {
      if (activity.parts.length < 3) errors.push(`${where}: minimal 3 bagian untuk disusun.`);
      const ids = activity.parts.map((part) => part.id);
      if (hasDuplicates(ids)) errors.push(`${where}: id bagian duplikat.`);
      if (hasDuplicates(activity.correctOrder)) {
        errors.push(`${where}: correctOrder memuat id duplikat.`);
      }
      if (
        activity.correctOrder.length !== ids.length ||
        !activity.correctOrder.every((id) => ids.includes(id))
      ) {
        errors.push(`${where}: correctOrder harus memuat semua id bagian tepat sekali.`);
      }
      if (activity.correctOrder.every((id, index) => id === ids[index])) {
        errors.push(`${where}: urutan bagian saat ini sudah benar semua; acak urutannya.`);
      }
      for (const part of activity.parts) {
        if (!isNonEmptyString(part.text)) errors.push(`${where}: teks bagian ${part.id} kosong.`);
      }
      if (!isNonEmptyString(activity.explanation)) errors.push(`${where}: explanation wajib diisi.`);
      break;
    }
    case "compare_answers": {
      if (activity.answers.length < 2) errors.push(`${where}: minimal 2 jawaban dibandingkan.`);
      const ids = activity.answers.map((a) => a.id);
      if (hasDuplicates(ids)) errors.push(`${where}: id jawaban duplikat.`);
      if (!ids.includes(activity.betterOptionId)) {
        errors.push(`${where}: betterOptionId tidak ada di daftar jawaban.`);
      }
      if (activity.criteria.length < 2) errors.push(`${where}: minimal 2 kriteria.`);
      for (const criterion of activity.criteria) {
        if (!isNonEmptyString(criterion)) errors.push(`${where}: kriteria kosong.`);
      }
      for (const answer of activity.answers) {
        if (!isNonEmptyString(answer.text)) errors.push(`${where}: teks jawaban ${answer.id} kosong.`);
        if (!isNonEmptyString(answer.analysis)) {
          errors.push(`${where}: analisis jawaban ${answer.id} kosong.`);
        }
      }
      if (!isNonEmptyString(activity.explanation)) errors.push(`${where}: explanation wajib diisi.`);
      break;
    }
    case "what_would_you_say":
    case "scenario_challenge": {
      if (activity.options.length < 3) errors.push(`${where}: minimal 3 opsi respons.`);
      const ids = activity.options.map((o) => o.id);
      if (hasDuplicates(ids)) errors.push(`${where}: id opsi duplikat.`);
      const scores: number[] = [];
      for (const option of activity.options) {
        if (!isNonEmptyString(option.text)) errors.push(`${where}: teks opsi ${option.id} kosong.`);
        if (!isNonEmptyString(option.feedback)) {
          errors.push(`${where}: feedback opsi ${option.id} kosong.`);
        }
        if (!isNonEmptyString(option.consequence)) {
          errors.push(`${where}: consequence opsi ${option.id} kosong.`);
        }
        if (
          typeof option.score !== "number" ||
          !Number.isInteger(option.score) ||
          option.score < 0 ||
          option.score > 100
        ) {
          errors.push(`${where}: skor opsi ${option.id} harus bilangan bulat 0..100.`);
        } else {
          scores.push(option.score);
        }
      }
      if (scores.length > 0 && Math.max(...scores) !== 100) {
        errors.push(`${where}: harus ada satu opsi dengan skor 100.`);
      }
      if (new Set(scores).size < 2) {
        errors.push(`${where}: skor opsi harus membedakan kualitas jawaban.`);
      }
      if (!isNonEmptyString(activity.explanation)) errors.push(`${where}: explanation wajib diisi.`);
      break;
    }
    case "independent_practice": {
      if (activity.guide.length < 2) errors.push(`${where}: guide minimal 2 poin.`);
      for (const item of activity.guide) {
        if (!isNonEmptyString(item)) errors.push(`${where}: poin guide kosong.`);
      }
      if (activity.rubric.length < 2) errors.push(`${where}: rubric minimal 2 kriteria.`);
      for (const row of activity.rubric) {
        if (!isNonEmptyString(row.criterion) || !isNonEmptyString(row.guidance)) {
          errors.push(`${where}: kriteria rubrik tidak lengkap.`);
        }
      }
      if (!Number.isInteger(activity.minChars) || activity.minChars < 20) {
        errors.push(`${where}: minChars minimal 20.`);
      }
      if (!isNonEmptyString(activity.modelAnswer)) {
        errors.push(`${where}: modelAnswer wajib diisi.`);
      } else if (activity.modelAnswer.trim().length < activity.minChars) {
        errors.push(`${where}: modelAnswer lebih pendek dari minChars.`);
      }
      break;
    }
    case "reflection": {
      if (activity.questions.length === 0) errors.push(`${where}: minimal 1 pertanyaan refleksi.`);
      const keys = activity.questions.map((item) => item.key);
      if (hasDuplicates(keys)) errors.push(`${where}: key pertanyaan duplikat.`);
      for (const item of activity.questions) {
        if (!isNonEmptyString(item.key) || !isNonEmptyString(item.text)) {
          errors.push(`${where}: pertanyaan refleksi tidak lengkap.`);
        }
      }
      if (!Number.isInteger(activity.minChars) || activity.minChars < 10) {
        errors.push(`${where}: minChars minimal 10.`);
      }
      break;
    }
  }
}

function lessonSignature(lesson: LessonContent): string {
  return JSON.stringify({
    title: lesson.title,
    summary: lesson.summary,
    objectives: lesson.objectives
  });
}

function activitySignature(activity: Activity): string {
  const { key: _key, ...rest } = activity;
  return JSON.stringify(rest);
}

export function validateLearningPackage(
  worlds: WorldContent[],
  lessons: LessonContent[]
): ContentValidationResult {
  const errors: string[] = [];

  if (worlds.length !== 10) {
    errors.push(`Jumlah dunia harus 10, ditemukan ${worlds.length}.`);
  }
  const worldKeys = worlds.map((w) => w.key);
  if (hasDuplicates(worldKeys)) errors.push("Key dunia duplikat.");
  const sortedWorlds = [...worlds].sort((a, b) => a.order - b.order);
  sortedWorlds.forEach((world, index) => {
    if (world.order !== index + 1) {
      errors.push(`Dunia ${world.key}: order harus ${index + 1}.`);
    }
    if (!isNonEmptyString(world.title) || !isNonEmptyString(world.subtitle)) {
      errors.push(`Dunia ${world.key}: title dan subtitle wajib diisi.`);
    }
    if (!isNonEmptyString(world.description) || !isNonEmptyString(world.objective)) {
      errors.push(`Dunia ${world.key}: description dan objective wajib diisi.`);
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test(world.accent)) {
      errors.push(`Dunia ${world.key}: accent harus warna hex 6 digit.`);
    }
    if (!Number.isInteger(world.estimatedMinutes) || world.estimatedMinutes <= 0) {
      errors.push(`Dunia ${world.key}: estimatedMinutes harus positif.`);
    }
    if (!isNonEmptyString(world.icon) || !isNonEmptyString(world.stage)) {
      errors.push(`Dunia ${world.key}: icon dan stage wajib diisi.`);
    }
  });

  if (lessons.length < 40 || lessons.length > 50) {
    errors.push(`Jumlah lesson harus 40–50, ditemukan ${lessons.length}.`);
  }

  const lessonKeys = lessons.map((l) => l.key);
  if (hasDuplicates(lessonKeys)) errors.push("Key lesson duplikat.");
  const titles = lessons.map((l) => l.title.trim().toLowerCase());
  if (hasDuplicates(titles)) errors.push("Judul lesson duplikat.");
  const sigs = lessons.map(lessonSignature);
  if (hasDuplicates(sigs)) errors.push("Ada lesson dengan ringkasan/tujuan identik.");

  const activitiesByType: Record<string, number> = {};
  const activityKeys: string[] = [];
  const activitySigs: string[] = [];
  let objectiveCount = 0;
  let subjectiveCount = 0;

  const lessonsByWorld = new Map<string, LessonContent[]>();
  for (const lesson of lessons) {
    const list = lessonsByWorld.get(lesson.worldKey) ?? [];
    list.push(lesson);
    lessonsByWorld.set(lesson.worldKey, list);
  }

  for (const world of worlds) {
    const worldLessons = (lessonsByWorld.get(world.key) ?? []).sort((a, b) => a.order - b.order);
    if (worldLessons.length === 0) {
      errors.push(`Dunia ${world.key} tidak memiliki lesson.`);
      continue;
    }
    worldLessons.forEach((lesson, index) => {
      if (lesson.order !== index + 1) {
        errors.push(`Lesson ${lesson.key}: order harus ${index + 1} di dalam dunianya.`);
      }
    });
  }

  for (const lesson of lessons) {
    const where = `lesson ${lesson.key || "(tanpa key)"}`;
    if (!isNonEmptyString(lesson.key) || !LESSON_KEY_PATTERN.test(lesson.key)) {
      errors.push(`${where}: key tidak valid.`);
    }
    if (!lesson.key.startsWith(`${lesson.worldKey}-l`)) {
      errors.push(`${where}: key harus diawali worldKey.`);
    }
    if (!worldKeys.includes(lesson.worldKey)) {
      errors.push(`${where}: worldKey tidak dikenal (${lesson.worldKey}).`);
    }
    if (!Number.isInteger(lesson.version) || lesson.version < 1) {
      errors.push(`${where}: version harus bilangan bulat >= 1.`);
    }
    if (!isNonEmptyString(lesson.title)) errors.push(`${where}: title wajib diisi.`);
    if (!isNonEmptyString(lesson.summary)) errors.push(`${where}: summary wajib diisi.`);
    if (!Number.isInteger(lesson.estimatedMinutes) || lesson.estimatedMinutes <= 0) {
      errors.push(`${where}: estimatedMinutes harus positif.`);
    }
    if (lesson.objectives.length < 2 || !lesson.objectives.every(isNonEmptyString)) {
      errors.push(`${where}: objectives minimal 2 dan tidak kosong.`);
    }
    if (lesson.materi.length < 3) {
      errors.push(`${where}: materi minimal 3 blok.`);
    }
    for (const block of lesson.materi) {
      if (block.type === "paragraph" || block.type === "heading" || block.type === "quote") {
        if (!isNonEmptyString(block.text)) errors.push(`${where}: blok materi ${block.type} kosong.`);
      } else if (block.type === "list") {
        if (block.items.length === 0 || !block.items.every(isNonEmptyString)) {
          errors.push(`${where}: blok list kosong.`);
        }
      } else if (block.type === "callout") {
        if (!isNonEmptyString(block.title) || !isNonEmptyString(block.text)) {
          errors.push(`${where}: callout tidak lengkap.`);
        }
      } else if (block.type === "table") {
        if (block.headers.length < 2 || block.rows.length === 0) {
          errors.push(`${where}: tabel tidak lengkap.`);
        }
        for (const row of block.rows) {
          if (row.length !== block.headers.length) {
            errors.push(`${where}: jumlah sel baris tabel tidak sama dengan header.`);
          }
          if (!row.every(isNonEmptyString)) errors.push(`${where}: sel tabel kosong.`);
        }
      }
    }
    if (lesson.concepts.length < 2) errors.push(`${where}: concepts minimal 2.`);
    for (const concept of lesson.concepts) {
      if (!isNonEmptyString(concept.title) || !isNonEmptyString(concept.body)) {
        errors.push(`${where}: concept tidak lengkap.`);
      }
    }
    if (lesson.examples.length < 2) errors.push(`${where}: examples minimal 2.`);
    for (const example of lesson.examples) {
      if (
        !isNonEmptyString(example.situation) ||
        !isNonEmptyString(example.answer) ||
        !isNonEmptyString(example.analysis)
      ) {
        errors.push(`${where}: example tidak lengkap.`);
      }
      if (!["kuat", "lemah", "bisa-diperbaiki"].includes(example.verdict)) {
        errors.push(`${where}: verdict example tidak dikenal.`);
      }
    }
    const verdicts = new Set(lesson.examples.map((e) => e.verdict));
    if (lesson.examples.length >= 2 && verdicts.size < 2) {
      errors.push(`${where}: examples harus menampilkan lebih dari satu kualitas jawaban.`);
    }
    if (lesson.commonMistakes.length < 2) errors.push(`${where}: commonMistakes minimal 2.`);
    for (const item of lesson.commonMistakes) {
      if (!isNonEmptyString(item.mistake) || !isNonEmptyString(item.impact) || !isNonEmptyString(item.fix)) {
        errors.push(`${where}: commonMistake tidak lengkap.`);
      }
    }
    if (lesson.summaryPoints.length < 2 || !lesson.summaryPoints.every(isNonEmptyString)) {
      errors.push(`${where}: summaryPoints minimal 2 dan tidak kosong.`);
    }
    if (!isNonEmptyString(lesson.application?.challenge) || !isNonEmptyString(lesson.application?.reflection)) {
      errors.push(`${where}: application.challenge dan reflection wajib diisi.`);
    }
    if (lesson.activities.length < 3) {
      errors.push(`${where}: minimal 3 aktivitas per lesson.`);
    }
    const lessonActivityKeys = lesson.activities.map((a) => a.key);
    if (hasDuplicates(lessonActivityKeys)) {
      errors.push(`${where}: key aktivitas duplikat di dalam lesson.`);
    }
    const worldOrder = worlds.find((w) => w.key === lesson.worldKey)?.order ?? 0;
    const expectedActivityPrefix = `w${String(worldOrder).padStart(2, "0")}-l${String(lesson.order).padStart(2, "0")}-a`;
    for (const activity of lesson.activities) {
      if (!activity.key.startsWith(expectedActivityPrefix)) {
        errors.push(
          `${where}: key aktivitas ${activity.key} harus diawali ${expectedActivityPrefix}.`
        );
      }
      validateActivity(activity, errors);
      activityKeys.push(activity.key);
      activitySigs.push(activitySignature(activity));
      activitiesByType[activity.type] = (activitiesByType[activity.type] ?? 0) + 1;
      if (isObjectiveActivity(activity.type)) objectiveCount += 1;
      else subjectiveCount += 1;
    }
  }

  if (hasDuplicates(activityKeys)) errors.push("Key aktivitas duplikat lintas lesson.");
  if (hasDuplicates(activitySigs)) errors.push("Ada aktivitas dengan isi identik (duplikat).");
  if (activityKeys.length < 135) {
    errors.push(`Total aktivitas minimal 135, ditemukan ${activityKeys.length}.`);
  }
  for (const type of ACTIVITY_TYPES) {
    if (!activitiesByType[type]) {
      errors.push(`Tipe aktivitas ${type} belum digunakan sama sekali.`);
    }
  }
  if (objectiveCount < 60) {
    errors.push(`Aktivitas objektif terlalu sedikit (${objectiveCount}).`);
  }
  if (subjectiveCount < 20) {
    errors.push(`Aktivitas subjektif terlalu sedikit (${subjectiveCount}).`);
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      worlds: worlds.length,
      lessons: lessons.length,
      activities: activityKeys.length,
      objectiveActivities: objectiveCount,
      subjectiveActivities: subjectiveCount,
      activityTypesUsed: Object.keys(activitiesByType).sort()
    }
  };
}

import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, pool } from "../client.js";
import { careerCatalog, careerSkills, skills } from "../schema/career.js";
import { modelManifests, rubricVersions } from "../schema/governance.js";
import { questionBank } from "../schema/interview.js";
import { learningResources } from "../schema/resources.js";
import { riasecInstruments, riasecItems } from "../schema/riasec.js";
import { logger } from "../../observability/logger.js";
import { seedMasterData } from "./seed.js";

/**
 * Non-production development & automated testing fixture seeder.
 * Refuses to run when NODE_ENV === "production".
 * Every fixture row is explicitly labeled as non-official / test_fixture so it is never
 * mistaken for approved psychological items (OD-08), approved rubric descriptors (OD-09),
 * or official ESCO/O*NET datasets (OD-07).
 */
export async function seedFixtureData() {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  if (nodeEnv === "production") {
    throw new Error("Refusing to run fixture seeder in production environment.");
  }
  if (nodeEnv !== "test" && process.env.ALLOW_DEV_FIXTURE_SEED !== "true") {
    throw new Error(
      "Refusing to seed test fixtures into non-test database. " +
        "Set NODE_ENV=test (automated tests) or ALLOW_DEV_FIXTURE_SEED=true explicitly on an isolated development database."
    );
  }

  await seedMasterData();

  // 1. RIASEC 18-item exploratory test fixture (OD-08)
  const riasecVersion = "riasec-fixture-v1";
  await db
    .insert(riasecInstruments)
    .values({
      version: riasecVersion,
      title: "INKARIER RIASEC Exploratory Fixture (18 Item - Dev/Test Only)",
      description:
        "Fixture pengembangan untuk menguji alur autosave, resume, dan scoring deterministik 6 dimensi RIASEC sebelum 18 butir final disetujui tim (OD-08).",
      status: "test_fixture",
      scaleMin: 1,
      scaleMax: 5,
      expectedItemCount: 18,
      itemsPerDimension: 3,
      source: "internal_test_fixture",
      licenseNote: "Development/test fixture only — NOT an approved psychometric instrument.",
      disclaimer:
        "Hasil RIASEC bersifat eksploratif untuk membantu mengenali minat awal, bukan psikotes resmi, diagnosis, atau penentu mutlak karier.",
      createdBy: "system:seed-fixture"
    })
    .onConflictDoNothing({ target: riasecInstruments.version });

  const fixtureRiasecItems: Array<{
    itemOrder: number;
    dimension: "R" | "I" | "A" | "S" | "E" | "C";
    text: string;
  }> = [
    { itemOrder: 1, dimension: "R", text: "[FIXTURE R1] Saya menikmati merakit, menguji, atau memperbaiki perangkat maupun sistem teknis secara langsung." },
    { itemOrder: 2, dimension: "R", text: "[FIXTURE R2] Saya lebih suka pekerjaan praktis dengan hasil nyata yang dapat langsung diuji." },
    { itemOrder: 3, dimension: "R", text: "[FIXTURE R3] Saya tertantang mempelajari cara kerja alat, infrastruktur, atau teknologi di balik layar." },
    { itemOrder: 4, dimension: "I", text: "[FIXTURE I1] Saya suka menganalisis masalah kompleks untuk menemukan akar penyebabnya." },
    { itemOrder: 5, dimension: "I", text: "[FIXTURE I2] Saya menikmati membaca data, pola, atau riset sebelum mengambil kesimpulan." },
    { itemOrder: 6, dimension: "I", text: "[FIXTURE I3] Saya senang merancang eksperimen kecil untuk menguji hipotesis." },
    { itemOrder: 7, dimension: "A", text: "[FIXTURE A1] Saya menikmati merancang tampilan visual, cerita, atau pengalaman pengguna yang kreatif." },
    { itemOrder: 8, dimension: "A", text: "[FIXTURE A2] Saya suka mengekspresikan ide dengan cara yang orisinal dan tidak kaku." },
    { itemOrder: 9, dimension: "A", text: "[FIXTURE A3] Saya tertarik mengeksplorasi estetika, tata letak, atau media komunikasi." },
    { itemOrder: 10, dimension: "S", text: "[FIXTURE S1] Saya merasa bersemangat ketika membantu orang lain memahami hal baru atau menyelesaikan kendala." },
    { itemOrder: 11, dimension: "S", text: "[FIXTURE S2] Saya menikmati bekerja kolaboratif dalam tim yang saling mendukung." },
    { itemOrder: 12, dimension: "S", text: "[FIXTURE S3] Saya peduli pada dampak sosial dan kenyamanan pengguna dari pekerjaan saya." },
    { itemOrder: 13, dimension: "E", text: "[FIXTURE E1] Saya tertantang memimpin inisiatif, mempresentasikan ide, atau menggerakkan tim." },
    { itemOrder: 14, dimension: "E", text: "[FIXTURE E2] Saya suka menyusun strategi untuk mencapai target proyek atau bisnis." },
    { itemOrder: 15, dimension: "E", text: "[FIXTURE E3] Saya nyaman bernegosiasi dan menyelaraskan kebutuhan berbagai pihak." },
    { itemOrder: 16, dimension: "C", text: "[FIXTURE C1] Saya suka bekerja dengan struktur, daftar periksa, dan dokumentasi yang rapi." },
    { itemOrder: 17, dimension: "C", text: "[FIXTURE C2] Saya teliti memeriksa detail, konsistensi data, dan kepatuhan terhadap prosedur." },
    { itemOrder: 18, dimension: "C", text: "[FIXTURE C3] Saya merasa nyaman mengelola jadwal, catatan, dan alur kerja yang teratur." }
  ];

  for (const item of fixtureRiasecItems) {
    await db
      .insert(riasecItems)
      .values({
        instrumentVersion: riasecVersion,
        itemOrder: item.itemOrder,
        dimension: item.dimension,
        text: item.text,
        reverseScored: false,
        active: true
      })
      .onConflictDoNothing();
  }

  // 2. Approved-for-test STAR rubric fixture (OD-09)
  const rubricFixtureVersion = "star-fixture-v1-id";
  await db
    .insert(rubricVersions)
    .values({
      version: rubricFixtureVersion,
      name: "INKARIER STAR Rubric Fixture (Dev/Test Only)",
      description:
        "Fixture rubrik untuk pengujian deterministic scorer di local/test. Bukan deskriptor final sebelum disetujui tim (OD-09).",
      weightsJson: {
        SITUATION: 15,
        TASK: 15,
        ACTION: 25,
        RESULT: 20,
        RELEVANCE: 15,
        COMMUNICATION_CLARITY: 10
      },
      descriptorsJson: {
        0: "Tidak ada bukti relevan atau tidak dapat dinilai.",
        1: "Bukti sangat minimal dan masih umum.",
        2: "Bukti dasar ada tetapi belum spesifik.",
        3: "Bukti jelas, relevan, dan cukup terstruktur.",
        4: "Bukti sangat spesifik, terukur/konkret, dan langsung menjawab pertanyaan."
      },
      scoringRulesJson: {
        scale_min: 0,
        scale_max: 4,
        min_transcript_words: 15,
        min_sufficient_dimensions: 3,
        required_core_dimensions: ["ACTION"],
        insufficient_returns_null_overall: true
      },
      status: "test_fixture",
      scoringEnabled: true,
      source: "internal_test_fixture",
      createdBy: "system:seed-fixture"
    })
    .onConflictDoNothing({ target: rubricVersions.version });

  // 3. Model manifest fixture
  await db
    .insert(modelManifests)
    .values({
      manifestVersion: "evidence-model-fixture-v1",
      artifactType: "evidence_extraction",
      name: "INKARIER Evidence Extractor Fixture Manifest",
      version: "1.0.0-fixture",
      sha256: "0000000000000000000000000000000000000000000000000000000000000000",
      actualSizeBytes: 0,
      runtime: "fastapi-external",
      locale: "id-ID",
      license: "TEST_FIXTURE_ONLY",
      promptVersion: "evidence-extraction-v1",
      preprocessingVersion: "transcript-clean-v1",
      approvalStatus: "test_fixture",
      metadataJson: { note: "Fixture manifest for local/CI backend testing." }
    })
    .onConflictDoNothing({ target: modelManifests.manifestVersion });

  // 4. Skills fixture
  const skillSeeds = [
    { slug: "rest-api-design", name: "REST API Design", category: "backend", description: "Merancang endpoint HTTP, status code, validasi, dan kontrak API." },
    { slug: "sql-postgresql", name: "SQL & PostgreSQL", category: "database", description: "Pemodelan tabel relasional, query, index, dan transaksi database." },
    { slug: "typescript-fundamentals", name: "TypeScript Fundamentals", category: "programming", description: "Tipe statis, interface, generics, dan penulisan kode yang aman." },
    { slug: "html-css-responsive", name: "HTML & Responsive CSS", category: "frontend", description: "Struktur semantik HTML, layout fleksibel, dan aksesibilitas web." },
    { slug: "javascript-dom", name: "JavaScript & State UI", category: "frontend", description: "Manipulasi DOM, async fetch, dan pengelolaan state aplikasi." },
    { slug: "data-cleaning-sql", name: "Data Cleaning & Analysis", category: "data", description: "Membersihkan dataset, agregasi, dan menyusun insight berbasis data." },
    { slug: "data-visualization", name: "Data Visualization", category: "data", description: "Menyajikan grafik dan laporan yang jujur dan mudah dipahami." },
    { slug: "user-research", name: "User Research & Usability", category: "design", description: "Wawancara pengguna, pemetaan masalah, dan pengujian kegunaan." },
    { slug: "wireframing-prototyping", name: "Wireframing & Prototyping", category: "design", description: "Menyusun alur layar, wireframe, dan prototipe interaktif." },
    { slug: "star-interview-communication", name: "Komunikasi STAR", category: "soft_skill", description: "Menyusun jawaban wawancara dengan struktur Situation, Task, Action, Result." }
  ];

  const skillIdBySlug = new Map<string, string>();
  for (const s of skillSeeds) {
    await db
      .insert(skills)
      .values({
        slug: s.slug,
        name: s.name,
        category: s.category,
        description: s.description,
        locale: "id-ID",
        source: "team_curated_fixture",
        sourceVersion: "fixture-v1",
        licenseNote: "Internal development fixture — replace with approved ESCO/O*NET taxonomy before release.",
        provenanceJson: { is_official: false, note: "Development/test fixture" }
      })
      .onConflictDoNothing({ target: skills.slug });

    const [row] = await db.select({ id: skills.id }).from(skills).where(eq(skills.slug, s.slug)).limit(1);
    if (row) skillIdBySlug.set(s.slug, row.id);
  }

  // 5. Career catalog fixture
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const salaryNote =
    "Data gaji tidak ditampilkan karena belum ada sumber gaji resmi terverifikasi untuk lokasi & level pengalaman ini (OD-07).";

  const careerSeeds = [
    {
      slug: "backend-developer",
      title: "Backend Developer",
      field: "Software Engineering",
      description: "Membangun dan memelihara API, logika bisnis, autentikasi, serta database aplikasi.",
      tasks: [
        "Merancang endpoint REST API dan validasi input",
        "Mengelola skema database relasional dan transaksi",
        "Menulis automated test dan memperbaiki bug layanan"
      ],
      educationPaths: ["Informatika", "Ilmu Komputer", "Sistem Informasi", "Otodidak / Bootcamp"],
      riasecTags: { R: 0.6, I: 0.9, A: 0.2, S: 0.3, E: 0.3, C: 0.7 },
      fieldTags: ["software", "backend", "api", "database", "teknologi"],
      experienceLevels: ["none", "beginner", "intermediate"],
      skills: ["rest-api-design", "sql-postgresql", "typescript-fundamentals", "star-interview-communication"]
    },
    {
      slug: "frontend-developer",
      title: "Frontend Developer",
      field: "Software Engineering",
      description: "Membangun antarmuka web responsif, aksesibel, dan terhubung ke API backend.",
      tasks: [
        "Mengimplementasikan komponen UI responsif",
        "Menghubungkan tampilan dengan REST API",
        "Memastikan aksesibilitas dan performa browser"
      ],
      educationPaths: ["Informatika", "Sistem Informasi", "Desain Komunikasi Visual", "Otodidak / Bootcamp"],
      riasecTags: { R: 0.4, I: 0.7, A: 0.8, S: 0.4, E: 0.3, C: 0.5 },
      fieldTags: ["software", "frontend", "web", "ui", "teknologi"],
      experienceLevels: ["none", "beginner", "intermediate"],
      skills: ["html-css-responsive", "javascript-dom", "typescript-fundamentals", "star-interview-communication"]
    },
    {
      slug: "data-analyst",
      title: "Data Analyst",
      field: "Data & Analytics",
      description: "Mengolah, membersihkan, dan menganalisis data untuk mendukung keputusan tim.",
      tasks: [
        "Membersihkan dan memvalidasi data mentah",
        "Menjalankan query SQL untuk menemukan pola",
        "Menyusun laporan dan visualisasi temuan"
      ],
      educationPaths: ["Statistika", "Matematika", "Sistem Informasi", "Ekonomi / Bisnis"],
      riasecTags: { R: 0.3, I: 0.9, A: 0.3, S: 0.4, E: 0.4, C: 0.8 },
      fieldTags: ["data", "analytics", "sql", "riset", "bisnis"],
      experienceLevels: ["none", "beginner", "intermediate"],
      skills: ["sql-postgresql", "data-cleaning-sql", "data-visualization", "star-interview-communication"]
    },
    {
      slug: "ui-ux-designer",
      title: "UI/UX Designer",
      field: "Product Design",
      description: "Merancang alur pengalaman pengguna dan antarmuka produk digital berdasarkan riset.",
      tasks: [
        "Melakukan wawancara pengguna dan pemetaan kebutuhan",
        "Membuat wireframe dan prototipe interaktif",
        "Menguji kemudahan penggunaan bersama pengguna"
      ],
      educationPaths: ["Desain Komunikasi Visual", "Sistem Informasi", "Psikologi", "Otodidak / Bootcamp"],
      riasecTags: { R: 0.2, I: 0.6, A: 0.9, S: 0.8, E: 0.4, C: 0.4 },
      fieldTags: ["design", "ui", "ux", "produk", "kreatif"],
      experienceLevels: ["none", "beginner", "intermediate"],
      skills: ["user-research", "wireframing-prototyping", "html-css-responsive", "star-interview-communication"]
    }
  ];

  const careerIdBySlug = new Map<string, string>();
  for (const c of careerSeeds) {
    await db
      .insert(careerCatalog)
      .values({
        slug: c.slug,
        title: c.title,
        field: c.field,
        description: c.description,
        tasksJson: c.tasks,
        educationPathsJson: c.educationPaths,
        riasecTagsJson: c.riasecTags,
        fieldTagsJson: c.fieldTags,
        experienceLevelsJson: c.experienceLevels,
        locale: "id-ID",
        source: "team_curated_fixture",
        sourceVersion: "fixture-v1",
        licenseNote: "Development/test fixture — not an official ESCO/O*NET import.",
        isOfficial: false,
        provenanceJson: { provider: "team_curated_fixture", is_official: false },
        salaryNote,
        fetchedAt: now,
        expiresAt,
        lifecycleStatus: "published"
      })
      .onConflictDoNothing({ target: careerCatalog.slug });

    const [row] = await db
      .select({ id: careerCatalog.id })
      .from(careerCatalog)
      .where(eq(careerCatalog.slug, c.slug))
      .limit(1);
    if (!row) continue;
    careerIdBySlug.set(c.slug, row.id);

    for (let i = 0; i < c.skills.length; i += 1) {
      const skillSlug = c.skills[i];
      if (!skillSlug) continue;
      const skillId = skillIdBySlug.get(skillSlug);
      if (!skillId) continue;
      await db
        .insert(careerSkills)
        .values({
          careerId: row.id,
          skillId,
          isCore: i < 3,
          importanceLevel: Math.max(1, 5 - i),
          expectedLevel: 2,
          sortOrder: i + 1,
          source: "team_curated_fixture",
          sourceVersion: "fixture-v1"
        })
        .onConflictDoNothing();
    }
  }

  // 6. Learning resources fixture (public official documentation links)
  const resourceSeeds = [
    {
      title: "MDN Web Docs — HTTP & REST Overview",
      provider: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview",
      format: "documentation" as const,
      level: "beginner" as const,
      locale: "id-ID",
      durationMinutes: 30,
      description: "Pengantar protokol HTTP, metode request, header, dan status code.",
      licenseNote: "CC-BY-SA 2.5 (MDN contributors)",
      skillSlug: "rest-api-design",
      careerSlug: "backend-developer"
    },
    {
      title: "PostgreSQL Official Tutorial",
      provider: "PostgreSQL Global Development Group",
      url: "https://www.postgresql.org/docs/current/tutorial.html",
      format: "documentation" as const,
      level: "beginner" as const,
      locale: "id-ID",
      durationMinutes: 45,
      description: "Panduan resmi dasar SQL, tabel relasional, dan transaksi di PostgreSQL.",
      licenseNote: "PostgreSQL License",
      skillSlug: "sql-postgresql",
      careerSlug: "backend-developer"
    },
    {
      title: "TypeScript Handbook for New Programmers",
      provider: "TypeScript Official",
      url: "https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html",
      format: "documentation" as const,
      level: "beginner" as const,
      locale: "id-ID",
      durationMinutes: 40,
      description: "Pengantar sistem tipe TypeScript untuk pemula.",
      licenseNote: "Apache-2.0 / Microsoft Docs",
      skillSlug: "typescript-fundamentals",
      careerSlug: "backend-developer"
    },
    {
      title: "MDN — Learn HTML & Responsive Design",
      provider: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Responsive_Design",
      format: "tutorial" as const,
      level: "beginner" as const,
      locale: "id-ID",
      durationMinutes: 35,
      description: "Dasar layout web responsif dan aksesibilitas antarmuka.",
      licenseNote: "CC-BY-SA 2.5 (MDN contributors)",
      skillSlug: "html-css-responsive",
      careerSlug: "frontend-developer"
    },
    {
      title: "Panduan Dasar Metode STAR untuk Wawancara Kerja",
      provider: "Wikipedia / INKARIER Reference",
      url: "https://en.wikipedia.org/wiki/Situation,_task,_action,_result",
      format: "article" as const,
      level: "all" as const,
      locale: "id-ID",
      durationMinutes: 15,
      description: "Cara menyusun jawaban wawancara berbasis proyek kuliah, PKL, atau organisasi dengan format STAR.",
      licenseNote: "CC BY-SA 4.0",
      skillSlug: "star-interview-communication",
      careerSlug: "backend-developer"
    }
  ];

  const existingResources = await db.select({ title: learningResources.title }).from(learningResources);
  const existingTitles = new Set(existingResources.map((r) => r.title));
  for (const r of resourceSeeds) {
    if (existingTitles.has(r.title)) continue;
    await db.insert(learningResources).values({
      title: r.title,
      provider: r.provider,
      url: r.url,
      format: r.format,
      level: r.level,
      locale: r.locale,
      durationMinutes: r.durationMinutes,
      description: r.description,
      licenseNote: r.licenseNote,
      isFree: true,
      skillId: skillIdBySlug.get(r.skillSlug) ?? null,
      careerId: careerIdBySlug.get(r.careerSlug) ?? null,
      lastCheckedAt: now,
      lifecycleStatus: "published",
      source: "team_curated_fixture",
      sourceVersion: "fixture-v1"
    });
  }

  // 7. Curated Question Bank fixture (OD-09) — enough for 3 and 5 question sessions
  const questionSeeds: Array<{
    questionCode: string;
    careerSlug: string | null;
    questionText: string;
    probes: string[];
    competencyTags: string[];
    level: "entry" | "junior";
    questionType:
      | "introduction"
      | "motivation"
      | "experience"
      | "problem_solving"
      | "collaboration"
      | "communication";
  }> = [
    {
      questionCode: "Q-GEN-001",
      careerSlug: null,
      questionText: "Ceritakan pengalaman proyek kuliah, magang, atau organisasi yang paling membuatmu bangga dan peran spesifikmu di dalamnya.",
      probes: ["Apa tantangan utama saat itu?", "Apa hasil akhir yang berhasil dicapai?"],
      competencyTags: ["ownership", "communication"],
      level: "entry",
      questionType: "introduction"
    },
    {
      questionCode: "Q-GEN-002",
      careerSlug: null,
      questionText: "Ceritakan saat kamu bekerja dalam tim dan terjadi perbedaan pendapat. Bagaimana kamu menyikapinya?",
      probes: ["Langkah konkret apa yang kamu ambil?", "Bagaimana dampaknya bagi tim?"],
      competencyTags: ["collaboration", "communication"],
      level: "entry",
      questionType: "collaboration"
    },
    {
      questionCode: "Q-GEN-003",
      careerSlug: null,
      questionText: "Ceritakan situasi ketika kamu harus mempelajari hal atau alat baru dalam waktu singkat untuk menyelesaikan tugas.",
      probes: ["Bagaimana cara kamu membaginya menjadi langkah belajar?", "Apa hasil akhirnya?"],
      competencyTags: ["learning_agility", "problem_solving"],
      level: "entry",
      questionType: "experience"
    },
    {
      questionCode: "Q-GEN-004",
      careerSlug: null,
      questionText: "Ceritakan pengalaman ketika rencanamu tidak berjalan sesuai harapan atau menemui kendala mendadak.",
      probes: ["Apa yang kamu ubah?", "Pelajaran apa yang kamu ambil?"],
      competencyTags: ["adaptability", "problem_solving"],
      level: "entry",
      questionType: "problem_solving"
    },
    {
      questionCode: "Q-GEN-005",
      careerSlug: null,
      questionText: "Apa yang memotivasimu melamar atau mempersiapkan diri untuk posisi ini, dan langkah nyata apa yang sudah kamu lakukan?",
      probes: ["Proyek atau latihan apa yang sudah kamu coba?"],
      competencyTags: ["motivation", "career_readiness"],
      level: "entry",
      questionType: "motivation"
    },
    {
      questionCode: "Q-BE-001",
      careerSlug: "backend-developer",
      questionText: "Ceritakan saat kamu memperbaiki bug atau error yang cukup sulit pada API atau database dalam proyekmu.",
      probes: ["Bagaimana kamu melacak akar masalahnya?", "Bagaimana kamu memastikan bug tidak terulang?"],
      competencyTags: ["debugging", "backend", "problem_solving"],
      level: "entry",
      questionType: "problem_solving"
    },
    {
      questionCode: "Q-BE-002",
      careerSlug: "backend-developer",
      questionText: "Ceritakan pengalamanmu merancang struktur data atau endpoint API untuk sebuah fitur aplikasi.",
      probes: ["Pertimbangan apa yang kamu gunakan?", "Bagaimana kamu menguji endpoint tersebut?"],
      competencyTags: ["api_design", "database", "experience"],
      level: "entry",
      questionType: "experience"
    },
    {
      questionCode: "Q-FE-001",
      careerSlug: "frontend-developer",
      questionText: "Ceritakan saat kamu membangun halaman atau komponen antarmuka yang harus bekerja baik di berbagai ukuran layar.",
      probes: ["Kendala tata letak apa yang kamu temui?", "Bagaimana kamu mengujinya?"],
      competencyTags: ["responsive_ui", "frontend", "problem_solving"],
      level: "entry",
      questionType: "experience"
    },
    {
      questionCode: "Q-DA-001",
      careerSlug: "data-analyst",
      questionText: "Ceritakan pengalamanmu membersihkan data yang berantakan atau tidak lengkap sebelum menganalisisnya.",
      probes: ["Langkah pembersihan apa yang kamu lakukan?", "Insight apa yang akhirnya ditemukan?"],
      competencyTags: ["data_cleaning", "analysis", "problem_solving"],
      level: "entry",
      questionType: "problem_solving"
    }
  ];

  for (const q of questionSeeds) {
    await db
      .insert(questionBank)
      .values({
        questionCode: q.questionCode,
        version: 1,
        careerId: q.careerSlug ? (careerIdBySlug.get(q.careerSlug) ?? null) : null,
        careerSlug: q.careerSlug,
        questionText: q.questionText,
        probesJson: q.probes,
        competencyTagsJson: q.competencyTags,
        level: q.level,
        questionType: q.questionType,
        locale: "id-ID",
        owner: "team:fixture",
        reviewer: "team:fixture",
        reviewedAt: now,
        rubricVersion: rubricFixtureVersion,
        source: "team_curated_fixture",
        lifecycleStatus: "published"
      })
      .onConflictDoNothing();
  }
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` ||
  process.argv[1]?.endsWith("seed-fixture.ts")
) {
  seedFixtureData()
    .then(() => {
      logger.info("Development/test fixture seed completed.");
    })
    .catch((error) => {
      logger.error("Fixture seed failed.", {
        error_message: error instanceof Error ? error.message : String(error)
      });
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}

# BE Repository Audit — Baseline Snapshot

**Catatan penting:** Ini ringkasan temuan dari snapshot repository yang diperiksa pada 25 Desember 2026. Ini bukan klaim bahwa source saat ini masih sama. Verifikasi ulang pada branch aktif, termasuk route consumer, schema, migration, dan tests.

## Stack yang teramati
Hono 4, Better Auth, Drizzle ORM, PostgreSQL, Zod.

## Area yang perlu diverifikasi
- Auth config: `src/config/auth.ts`.
- Auth middleware: `src/middleware/auth.ts`.
- Stage guards: `src/middleware/guards.ts`.
- App/router composition: `src/app.ts`.
- Learning routes: `src/modules/learning/routes.ts`.
- Admin routes: `src/modules/admin/routes.ts`.
- AI typed client: `src/services/ai-service.client.ts`.
- Progress module: `src/modules/progress/*`.
- Routing state: `src/services/routing-state.ts`.

## Risiko/pertanyaan audit
1. Bedakan missing/invalid session (401) dari dependency failure (5xx); jangan menelan semua error auth sebagai guest.
2. Pastikan onboarding gate dipasang pada route group dan business service yang tepat.
3. Uji ownership scoping pada target, session, answer, report, learning path, attempt, dan progress.
4. Pastikan FE hanya memanggil BE dan AI dipanggil melalui server-side client.
5. Inventaris fitur AI yang endpoint-nya sudah tersedia dan cocokkan dengan adapter BE; jangan menganggap endpoint AI belum ada hanya karena BE belum memakainya.
6. Pisahkan learning content library, personalized path hasil diagnosis, dan real user test attempts.
7. Audit model learning legacy dan pemakaian aktual sebelum deprecate/drop.
8. Pastikan idempotency, provenance, status handling, timeout, retry, dan error mapping untuk AI orchestration.

## Prioritas implementasi BE
- Auth/session semantics, onboarding authorization, dan per-resource ownership.
- Canonical interview/report persistence dan satu score-of-record.
- Typed adapter BE untuk mengintegrasikan endpoint AI yang sudah ada sesuai contract.
- Persist personal learning path sebagai snapshot dengan provenance; grader mengambil answer key dari server-side snapshot.
- Observability tanpa logging transcript/PII/token/secret yang tidak perlu.

**Catatan AI:** Jika ada fitur AI yang telah selesai di repository AI, jangan bangun ulang di BE. Tugas BE adalah validasi, authorization, orchestration, persistence, dan mapping kontrak.

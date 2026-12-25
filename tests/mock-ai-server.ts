import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

/**
 * Standalone Mock HTTP Server for LOCAL / AUTOMATED TESTING ONLY.
 * Strictly separated from production backend code (`src/services/ai-service.client.ts`).
 * Simulates the external FastAPI AI/ML service contract for testing.
 */
export function createMockAiServer(options: { expectedApiKey?: string } = {}) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Mock AI server is strictly forbidden in production.");
  }
  const expectedKey = options.expectedApiKey ?? process.env.AI_SERVICE_API_KEY ?? "test-ai-key";

  return createServer((req: IncomingMessage, res: ServerResponse) => {
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", mode: "test_mock" }));
      return;
    }

    const supportedPaths = new Set([
      "/internal/v1/evidence-extractions",
      "/internal/v1/interview/next-question",
      "/internal/v1/interview/reports",
      "/internal/ai/v1/learning-path/generate",
      "/internal/ai/v1/learning-path/grade-test",
      "/internal/ai/v1/coaching/review",
      "/internal/ai/v1/coaching/summary",
      "/internal/ai/v1/coaching/instructor",
      "/internal/ai/v1/tracking/analyze",
      "/internal/ai/v1/assessment/realtime"
    ]);

    if (req.method !== "POST" || !req.url || !supportedPaths.has(req.url)) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { code: "NOT_FOUND", message: "Not found" } }));
      return;
    }

    const apiKeyHeader = req.headers["x-internal-api-key"];
    const authHeader = req.headers.authorization;
    const validKey =
      apiKeyHeader === expectedKey || authHeader === `Bearer ${expectedKey}`;
    if (!validKey) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { code: "UNAUTHORIZED", message: "Invalid API key" } }));
      return;
    }

    let rawBody = "";
    req.on("data", (chunk) => {
      rawBody += chunk;
    });
    req.on("end", () => {
      let body: Record<string, unknown>;
      try {
        body = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: { code: "VALIDATION_ERROR", message: "Bad JSON" } }));
        return;
      }

      const requestId = String(body.request_id ?? "mock-req");

      if (
        req.url === "/internal/ai/v1/coaching/review" ||
        req.url === "/internal/ai/v1/coaching/summary" ||
        req.url === "/internal/ai/v1/coaching/instructor"
      ) {
        const targetRole = String(body.target_role ?? "General");
        const userQuestion = String(body.user_question ?? "");
        const marker = `${targetRole} ${userQuestion}`;

        if (marker.includes("[[MOCK_COACHING_FAIL]]")) {
          res.writeHead(503, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              error: { code: "LLM_UNAVAILABLE", message: "Coaching LLM unavailable" }
            })
          );
          return;
        }
        if (marker.includes("[[MOCK_COACHING_INVALID]]")) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ request_id: requestId, invalid_coaching: true }));
          return;
        }

        const nowIso = new Date().toISOString();
        const turns = Array.isArray(body.turns) ? body.turns : [];
        const provenance = {
          data_source: "realtime_actual_data",
          evaluated_at: nowIso,
          captured_at: null,
          is_final: true,
          records_processed: Math.max(1, turns.length),
          verified_quotes_count: 2,
          unverified_quotes_discarded: 0,
          grounded_only: true
        };
        const metadata = {
          model: "mock-coaching-v1",
          prompt_version: "coaching_assistant_v1",
          rubric_version: "rubric_star_v1",
          extractor_version: "0.1.0"
        };

        if (req.url === "/internal/ai/v1/coaching/review") {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              request_id: requestId,
              session_id: body.session_id ?? null,
              verdict: "NEEDS_IMPROVEMENT",
              overall_score: 79,
              dimension_reviews: [
                {
                  dimension: "action",
                  score_0_to_4: 3,
                  score_0_to_100: 75,
                  status: "SUPPORTED",
                  rating_label: "Cukup Baik",
                  verified_quotes: ["Saya merancang ulang alur query"],
                  comment: "Langkah personal sudah jelas dan dapat diperdalam."
                }
              ],
              strengths: ["Konteks proyek dijelaskan cukup runtut."],
              improvement_areas: ["Tambahkan metrik dampak pada bagian Result."],
              detected_mistakes: [
                {
                  code: "VAGUE_OR_UNMEASURED_RESULT",
                  dimension: "result",
                  severity: "medium",
                  title: "Hasil belum terukur",
                  explanation: "Dampak akhir belum memuat angka atau perubahan konkret.",
                  evidence_excerpt: null,
                  correction_instruction: "Sebutkan metrik sebelum dan sesudah perbaikan.",
                  before_after_template: "Sebelum: [kondisi]. Sesudah: [dampak terukur]."
                }
              ],
              actionable_checklist: ["Tambahkan angka dampak pada penutup STAR."],
              review_narrative:
                "Struktur STAR sudah terbangun; perkuat bagian Result agar lebih konkret.",
              source: "llm_validated",
              limitations: ["Output coaching tambahan, bukan skor resmi."],
              validation_warnings: [],
              data_provenance: provenance,
              metadata
            })
          );
          return;
        }

        if (req.url === "/internal/ai/v1/coaching/summary") {
          const style = String(body.style ?? "brief");
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              request_id: requestId,
              session_id: body.session_id ?? null,
              style,
              executive_summary: `Ringkasan (${style}) berdasarkan bukti jawaban sesi untuk ${targetRole}.`,
              key_points: ["Alur Situation dan Action sudah terlihat."],
              verified_highlights: ["Tindakan personal disebutkan secara eksplisit."],
              top_gaps: ["Dampak terukur pada Result masih perlu diperkuat."],
              next_focus: "Latih penutupan Result dengan metrik konkret.",
              metrics: {
                total_turns: Math.max(1, turns.length),
                scored_turns: Math.max(1, turns.length),
                insufficient_turns: 0,
                average_score: 82,
                strongest_dimension: "action",
                weakest_dimension: "result"
              },
              source: "llm_validated",
              validation_warnings: [],
              data_provenance: provenance,
              metadata
            })
          );
          return;
        }

        // /internal/ai/v1/coaching/instructor
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            turn_id: body.turn_id ?? null,
            overall_status: "SCORED",
            overall_score: 78,
            mistakes: [
              {
                code: "VAGUE_OR_UNMEASURED_RESULT",
                dimension: "result",
                severity: "medium",
                title: "Result masih umum",
                explanation: "Tambahkan metrik konkret setelah tindakan dilakukan.",
                evidence_excerpt: null,
                correction_instruction: "Jelaskan perubahan kuantitatif atau kualitatif nyata.",
                before_after_template: "Setelah [aksi], [metrik] membaik dari [X] menjadi [Y]."
              }
            ],
            mistake_count_by_severity: { high: 0, medium: 1, low: 0 },
            instructor_guidance:
              "Fokus memperjelas kontribusi personal dan hasil terukur di akhir jawaban.",
            step_by_step_fix: [
              "Sebutkan peran pribadimu secara eksplisit.",
              "Tutup dengan dampak terukur."
            ],
            practice_drill: "Ulangi jawaban ini dalam 90 detik dengan 1 angka dampak nyata.",
            answer_structure_template:
              "Situation: [konteks] -> Task: [tanggung jawab] -> Action: [langkah] -> Result: [dampak].",
            source: "llm_validated",
            validation_warnings: [],
            data_provenance: provenance,
            metadata
          })
        );
        return;
      }

      if (req.url === "/internal/ai/v1/assessment/realtime") {
        const transcript = String(body.transcript ?? "");
        if (transcript.includes("[[MOCK_RT_FAIL]]")) {
          res.writeHead(503, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              error: { code: "LLM_TIMEOUT", message: "Realtime assessment unavailable" }
            })
          );
          return;
        }
        const words = transcript.trim().split(/\s+/).filter(Boolean);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            session_id: String(body.session_id ?? "s"),
            turn_id: String(body.turn_id ?? "t"),
            assessment_status: "STREAMING_PARTIAL",
            overall_score: 77,
            rubric_score_0_to_4: 3.1,
            dimension_scores: {},
            delivery_metrics: {
              word_count: words.length,
              speaking_duration_seconds: null,
              words_per_minute: null,
              pacing_status: "not_measured",
              filler_word_count: 0,
              filler_words_found: [],
              filler_ratio_percent: 0,
              star_coverage_ratio: 0.5,
              response_latency_ms: null,
              pause_count: null
            },
            live_mistakes: [
              {
                code: "VAGUE_OR_UNMEASURED_RESULT",
                dimension: "result",
                severity: "medium",
                title: "Tambahkan hasil konkret",
                explanation: "Sebutkan dampak terukur dari langkah yang kamu ambil.",
                evidence_excerpt: null,
                correction_instruction: "Lengkapi bagian Result.",
                before_after_template: "Hasilnya: [metrik/perubahan nyata]."
              }
            ],
            suggested_probe: {
              probe_id: "probe-result-1",
              dimension: "result",
              prompt: "Apa dampak atau hasil akhir yang bisa diukur dari langkahmu?"
            },
            session_snapshot: {
              session_turn_count: 1,
              scored_turn_count: 0,
              live_session_average_score: 77,
              delta_vs_previous_turn: null,
              live_trend: "insufficient_data"
            },
            data_provenance: {
              data_source: "realtime_actual_data",
              evaluated_at: new Date().toISOString(),
              captured_at: null,
              is_final: false,
              records_processed: 1,
              verified_quotes_count: 0,
              unverified_quotes_discarded: 0,
              grounded_only: true
            },
            metadata: {
              model: "mock-realtime-v1",
              prompt_version: "realtime_v1",
              rubric_version: "rubric_star_v1",
              extractor_version: "0.1.0"
            }
          })
        );
        return;
      }

      if (req.url === "/internal/ai/v1/tracking/analyze") {
        const targetRole = String(body.target_role ?? "General");
        if (targetRole.includes("[[MOCK_TRACKING_FAIL]]")) {
          res.writeHead(503, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              error: { code: "UNAVAILABLE", message: "Tracking unavailable" }
            })
          );
          return;
        }
        const records = Array.isArray(body.records)
          ? (body.records as Array<Record<string, unknown>>)
          : [];
        const scored = records.filter((r) => typeof r.overall_score === "number");
        const scores = scored.map((r) => Number(r.overall_score));
        const earliest = scores.length > 0 ? scores[0]! : null;
        const latest = scores.length > 0 ? scores[scores.length - 1]! : null;
        const avg =
          scores.length > 0
            ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100
            : null;
        const delta =
          earliest !== null && latest !== null
            ? Math.round((latest - earliest) * 100) / 100
            : null;
        const trend =
          scores.length < 2
            ? "insufficient_data"
            : delta !== null && delta > 2
              ? "improving"
              : delta !== null && delta < -2
                ? "declining"
                : "stable";

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            user_id: String(body.user_id ?? "u"),
            target_role: targetRole,
            total_records: records.length,
            scored_records: scored.length,
            insufficient_records: records.length - scored.length,
            trend,
            score_summary: {
              latest_score: latest,
              earliest_score: earliest,
              average_score: avg,
              best_score: scores.length > 0 ? Math.max(...scores) : null,
              lowest_score: scores.length > 0 ? Math.min(...scores) : null,
              delta_from_start: delta,
              recent_vs_previous_delta: delta
            },
            dimension_progress: [
              {
                dimension: "action",
                attempts: scored.length,
                average_score: 86,
                latest_score: 90,
                delta: 4,
                mastery_level: "strong",
                trend: "improving"
              }
            ],
            strongest_dimensions: ["action"],
            weakest_dimensions: ["result"],
            recurring_mistakes: [],
            readiness_level: scores.length >= 2 ? "almost_ready" : "insufficient_data",
            recommended_focus_dimensions: ["result"],
            timeline: records.map((r) => ({
              record_id: String(r.record_id),
              recorded_at: String(r.recorded_at),
              record_type: String(r.record_type ?? "interview_session"),
              overall_score: typeof r.overall_score === "number" ? r.overall_score : null,
              evaluation_status: r.evaluation_status ? String(r.evaluation_status) : null
            })),
            insights: [
              `Tren historis berdasarkan ${scored.length} sesi kompatibel berstatus ${trend}.`
            ],
            data_provenance: {
              data_source: "realtime_actual_data",
              evaluated_at: new Date().toISOString(),
              captured_at: null,
              is_final: true,
              records_processed: records.length,
              verified_quotes_count: 0,
              unverified_quotes_discarded: 0,
              grounded_only: true
            }
          })
        );
        return;
      }

      if (req.url === "/internal/v1/interview/next-question") {
        const ctx = (body.interview_context ?? {}) as Record<string, unknown>;
        const targetRole = String(ctx.target_role ?? "Kandidat");
        const additionalContext = String(ctx.additional_context ?? "");
        const history = Array.isArray(body.conversation_history)
          ? (body.conversation_history as Array<Record<string, unknown>>)
          : [];
        const currentCount = Number(body.current_question_count ?? history.length);

        if (additionalContext.includes("[[MOCK_NEXT_Q_UNREACHABLE]]")) {
          res.writeHead(503, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({ error: { code: "UNAVAILABLE", message: "AI unavailable" } })
          );
          return;
        }

        if (additionalContext.includes("[[MOCK_NEXT_Q_INVALID]]")) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ request_id: requestId, wrong_shape: true }));
          return;
        }

        if (additionalContext.includes("[[MOCK_NEXT_Q_BAD_PARENT]]")) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              request_id: requestId,
              question: {
                question_text: "Pertanyaan lanjutan dengan parent invalid.",
                question_type: "experience",
                level: "entry",
                competency_tags: ["problem_solving"],
                probes: [],
                is_follow_up: true,
                parent_turn_id: "00000000-0000-4000-8000-000000000099",
                question_version: "mock-adaptive-q-v1"
              },
              prompt_version: "mock-adaptive-prompt-v1",
              model_manifest_version: "mock-ai-model-v1"
            })
          );
          return;
        }

        if (additionalContext.includes("[[MOCK_NEXT_Q_SLOW]]")) {
          setTimeout(() => {
            if (res.writableEnded) return;
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({
                request_id: requestId,
                question: {
                  question_text: `[Mock Adaptive Q${currentCount + 1}] Ceritakan tantangan utama sebagai ${targetRole}.`,
                  question_type: currentCount === 0 ? "introduction" : "experience",
                  level: "entry",
                  competency_tags: ["star"],
                  probes: ["Apa hasil yang dicapai?"],
                  is_follow_up: false,
                  parent_turn_id: null,
                  question_version: "mock-adaptive-q-v1"
                },
                prompt_version: "mock-adaptive-prompt-v1",
                model_manifest_version: "mock-ai-model-v1"
              })
            );
          }, 250);
          return;
        }

        const lastTurn = history[history.length - 1];
        const wantsFollowUp =
          history.length > 0 &&
          (currentCount === 1 || lastTurn?.evaluation_status === "INSUFFICIENT_EVIDENCE");

        const questionText =
          history.length === 0
            ? `[Mock Adaptive Q1] Perkenalkan dirimu dan ceritakan motivasi melamar sebagai ${targetRole}.`
            : wantsFollowUp
              ? `[Mock Adaptive Follow-Up Q${currentCount + 1}] Bisa jelaskan lebih spesifik hasil terukur dari langkah yang kamu sebutkan sebelumnya?`
              : `[Mock Adaptive Q${currentCount + 1}] Ceritakan pengalaman kolaborasi atau pemecahan masalah lain yang relevan untuk ${targetRole}.`;

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            question: {
              question_text: questionText,
              question_type:
                history.length === 0
                  ? "introduction"
                  : wantsFollowUp
                    ? "experience"
                    : "problem_solving",
              level: "entry",
              competency_tags: wantsFollowUp ? ["result", "star"] : ["problem_solving"],
              probes: ["Apa tindakan spesifikmu?", "Bagaimana hasilnya diukur?"],
              is_follow_up: wantsFollowUp,
              parent_turn_id: wantsFollowUp ? String(lastTurn?.turn_id ?? "") || null : null,
              question_version: "mock-adaptive-q-v1"
            },
            prompt_version: "mock-adaptive-prompt-v1",
            model_manifest_version: "mock-ai-model-v1"
          })
        );
        return;
      }

      if (req.url === "/internal/ai/v1/learning-path/generate") {
        const targetRole = String(body.target_role ?? "Backend Developer");
        const experienceLevel = String(body.experience_level ?? "entry");
        const language = String(body.language ?? "id");
        const weakDims = Array.isArray(body.weak_dimensions) && body.weak_dimensions.length > 0
          ? body.weak_dimensions.map(String)
          : ["result", "action"];

        const sendLearningPathResponse = () => {
          if (res.writableEnded) return;
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              request_id: requestId,
              path_id: `lp-mock-${requestId}`,
              target_role: targetRole,
              experience_level: experienceLevel,
              language,
              summary: `Jalur belajar personal untuk ${targetRole} berdasarkan kelemahan evaluasi aktual.`,
              focus_dimensions: weakDims,
              estimated_total_minutes: 30,
              modules: [
                {
                  module_id: "mod-result-1",
                  order: 1,
                  title: "Memperkuat Dampak Terukur (Result)",
                  target_dimension: weakDims[0] ?? "result",
                  priority: "high",
                  objective: "Menyajikan metrik hasil sebelum dan sesudah implementasi.",
                  estimated_minutes: 30,
                  pass_threshold_score: 70,
                  practice_tips: ["Sebutkan metrik terukur atau perubahan proses yang nyata."],
                  test_items: [
                    {
                      item_id: "item-mcq-1",
                      test_type: "multiple_choice",
                      target_dimension: weakDims[0] ?? "result",
                      difficulty: experienceLevel,
                      prompt: "Manakah kalimat Result yang paling kuat dalam jawaban STAR?",
                      context_excerpt: null,
                      options: [
                        { option_id: "A", text: "Hasilnya berjalan dengan cukup baik." },
                        {
                          option_id: "B",
                          text: "Latensi API turun dari 1.2 detik menjadi 180 ms dan error 500 berkurang 95%."
                        }
                      ],
                      correct_option_id: "B",
                      explanation: "Opsi B menyertakan dampak kuantitatif yang jelas.",
                      expected_elements: [],
                      points: 50
                    },
                    {
                      item_id: "item-star-1",
                      test_type: "star_scenario",
                      target_dimension: weakDims[0] ?? "result",
                      difficulty: experienceLevel,
                      prompt: "Tuliskan bagian Result dari proyek perbaikan performa yang pernah kamu kerjakan.",
                      context_excerpt: null,
                      options: [],
                      correct_option_id: null,
                      explanation: "Sertakan kondisi awal, perubahan, dan dampak nyata.",
                      expected_elements: ["action", "result"],
                      points: 50
                    }
                  ]
                }
              ],
              answer_key_token: "mock-signed-token",
              source: "llm_validated",
              metadata: {
                model_manifest_version: "mock-ai-model-v1",
                prompt_version: "learning_path_test_v1",
                rubric_version: "star-v1-id"
              }
            })
          );
        };

        if (targetRole.includes("[[MOCK_LP_SLOW]]")) {
          setTimeout(sendLearningPathResponse, 200);
          return;
        }
        sendLearningPathResponse();
        return;
      }

      if (req.url === "/internal/ai/v1/learning-path/grade-test") {
        const items = Array.isArray(body.items)
          ? (body.items as Array<Record<string, unknown>>)
          : [];
        const submissions = Array.isArray(body.submissions)
          ? (body.submissions as Array<Record<string, unknown>>)
          : [];
        const subById = new Map(submissions.map((s) => [String(s.item_id ?? ""), s]));

        let earnedTotal = 0;
        let maxTotal = 0;
        const itemResults = items.map((item) => {
          const itemId = String(item.item_id ?? "");
          const testType = String(item.test_type ?? "multiple_choice");
          const maxPoints = Number(item.points ?? 10);
          maxTotal += maxPoints;
          const sub = subById.get(itemId);
          if (!sub) {
            return {
              item_id: itemId,
              test_type: testType,
              target_dimension: String(item.target_dimension ?? "result"),
              earned_points: 0,
              max_points: maxPoints,
              is_correct: false,
              status: "UNANSWERED",
              feedback: "Belum dijawab.",
              verified_quotes: [],
              mistakes: []
            };
          }
          if (testType === "multiple_choice" || testType === "error_spotting") {
            const correct = sub.selected_option_id === item.correct_option_id;
            const earned = correct ? maxPoints : 0;
            earnedTotal += earned;
            return {
              item_id: itemId,
              test_type: testType,
              target_dimension: String(item.target_dimension ?? "result"),
              earned_points: earned,
              max_points: maxPoints,
              is_correct: correct,
              status: correct ? "CORRECT" : "INCORRECT",
              feedback: correct ? "Jawaban tepat." : "Pilihan belum tepat.",
              verified_quotes: [],
              mistakes: []
            };
          }
          const text = String(sub.answer_text ?? "").trim();
          const sufficient = text.split(/\s+/).length >= 10;
          const earned = sufficient ? maxPoints : 0;
          earnedTotal += earned;
          return {
            item_id: itemId,
            test_type: testType,
            target_dimension: String(item.target_dimension ?? "result"),
            earned_points: earned,
            max_points: maxPoints,
            is_correct: null,
            status: sufficient ? "SCORED" : "INSUFFICIENT_EVIDENCE",
            feedback: sufficient
              ? "Bukti tindakan dan hasil cukup spesifik."
              : "Jawaban terlalu singkat untuk dinilai.",
            verified_quotes: sufficient ? [text.slice(0, 80)] : [],
            mistakes: []
          };
        });

        const scorePct = maxTotal > 0 ? Math.round((earnedTotal / maxTotal) * 10000) / 100 : 0;
        const threshold = Number(body.pass_threshold_score ?? 70);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            path_id: String(body.path_id ?? "lp-mock"),
            module_id: String(body.module_id ?? "mod-result-1"),
            earned_points: earnedTotal,
            max_points: maxTotal,
            score_percentage: scorePct,
            passed: scorePct >= threshold,
            pass_threshold_score: threshold,
            item_results: itemResults,
            weak_dimensions_remaining: scorePct >= threshold ? [] : ["result"],
            detected_mistakes: [],
            next_recommendation:
              scorePct >= threshold
                ? "Lanjutkan ke simulasi wawancara ulang."
                : "Perkuat bagian Result dengan metrik terukur.",
            metadata: {
              model_manifest_version: "mock-ai-model-v1",
              prompt_version: "learning_path_test_v1"
            }
          })
        );
        return;
      }

      if (req.url === "/internal/v1/interview/reports") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            overall_score: 82.5,
            dimension_scores: {
              SITUATION: 80,
              TASK: 80,
              ACTION: 85,
              RESULT: 85,
              RELEVANCE: 82,
              COMMUNICATION_CLARITY: 83
            },
            strengths: ["Menjelaskan konteks dan langkah teknis secara terstruktur."],
            weaknesses: ["Dampak terukur bisa diperkuat pada beberapa jawaban."],
            improvement_suggestions: ["Sertakan metrik sebelum dan sesudah implementasi."],
            summary_text: "Kandidat menunjukkan pemahaman teknis dan alur STAR yang baik.",
            star_analysis: { structure_complete: true },
            evaluation_version: "ai-eval-v2",
            model_manifest_version: "mock-ai-model-v1"
          })
        );
        return;
      }

      const transcript = String(body.transcript ?? "");
      const modelManifestVersion = String(
        body.model_manifest_version ?? "evidence-model-fixture-v1"
      );

      if (transcript.includes("[[MOCK_TIMEOUT]]")) {
        setTimeout(() => {
          if (!res.writableEnded) {
            res.writeHead(504, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: { code: "TIMEOUT", message: "Timed out" } }));
          }
        }, 3000);
        return;
      }

      if (transcript.includes("[[MOCK_INVALID_RESPONSE]]")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ broken: true, missing_required_fields: 123 }));
        return;
      }

      if (transcript.includes("[[MOCK_FAKE_QUOTE]]")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            extraction_status: "COMPLETED",
            evidence: [
              {
                dimension: "situation",
                status: "EVIDENCE_FOUND",
                quote: "Kalimat palsu yang tidak pernah ada di transkrip pengguna",
                start_offset: 0,
                end_offset: 57,
                confidence: 0.95,
                rationale: "Fabricated quote test."
              },
              {
                dimension: "action",
                status: "EVIDENCE_FOUND",
                quote: "Kutipan karangan AI yang tidak valid",
                start_offset: 10,
                end_offset: 46,
                confidence: 0.91,
                rationale: "Fabricated action quote test."
              }
            ],
            missing_aspects: ["Hasil belum disebutkan."],
            feedback_draft: "Test feedback dengan quote palsu.",
            model_manifest_version: modelManifestVersion
          })
        );
        return;
      }

      if (transcript.includes("[[MOCK_INSUFFICIENT]]")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            extraction_status: "INSUFFICIENT_EVIDENCE",
            evidence: [
              { dimension: "situation", status: "NOT_MENTIONED" },
              { dimension: "task", status: "NOT_MENTIONED" },
              { dimension: "action", status: "NOT_MENTIONED" },
              { dimension: "result", status: "NOT_MENTIONED" },
              { dimension: "relevance", status: "AMBIGUOUS" },
              { dimension: "clarity", status: "AMBIGUOUS" }
            ],
            missing_aspects: [
              "Konteks situasi belum dijelaskan.",
              "Tindakan konkret belum disebutkan.",
              "Hasil akhir belum dijelaskan."
            ],
            feedback_draft: "Jawaban terlalu singkat untuk dinilai secara adil.",
            model_manifest_version: modelManifestVersion
          })
        );
        return;
      }

      const sentences = transcript
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 10);

      const pick = (idx: number) =>
        sentences[idx] ?? sentences[0] ?? transcript.slice(0, Math.min(40, transcript.length));

      const makeFound = (
        dimension: string,
        quoteText: string,
        confidence: number,
        rationale: string
      ) => {
        const start = transcript.indexOf(quoteText);
        return {
          dimension,
          status: "EVIDENCE_FOUND",
          quote: quoteText,
          start_offset: start >= 0 ? start : 0,
          end_offset: start >= 0 ? start + quoteText.length : quoteText.length,
          confidence,
          rationale
        };
      };

      const omitScore = transcript.includes("[[MOCK_NO_SCORE]]");

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          request_id: requestId,
          extraction_status: "COMPLETED",
          evidence: [
            makeFound("situation", pick(0), 0.88, "Konteks proyek atau situasi dijelaskan."),
            makeFound("task", pick(1), 0.84, "Tanggung jawab kandidat terlihat jelas."),
            makeFound("action", pick(2), 0.9, "Tindakan spesifik yang dilakukan kandidat disebutkan."),
            makeFound("result", pick(3), 0.85, "Hasil atau dampak tindakan dijelaskan."),
            makeFound("relevance", pick(0), 0.86, "Jawaban relevan dengan pertanyaan wawancara."),
            makeFound("clarity", pick(2), 0.82, "Alur penyampaian mudah dipahami.")
          ],
          missing_aspects: [],
          feedback_draft: "Struktur STAR sudah cukup jelas dan didukung tindakan konkret.",
          improvement_tips: [
            "Pertahankan alur STAR dan tambahkan dampak terukur bila tersedia."
          ],
          improved_example: null,
          ...(omitScore
            ? {}
            : {
                overall_score: 84,
                dimension_scores: {
                  SITUATION: 85,
                  TASK: 80,
                  ACTION: 90,
                  RESULT: 82,
                  RELEVANCE: 85,
                  COMMUNICATION_CLARITY: 82
                },
                strengths: ["Langkah teknis spesifik dijelaskan dengan baik."],
                weaknesses: [],
                evaluation_version: "ai-eval-v2"
              }),
          model_manifest_version: modelManifestVersion,
          prompt_version: "mock-prompt-v1"
        })
      );
    });
  });
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` ||
  process.argv[1]?.endsWith("mock-ai-server.ts")
) {
  if (process.env.NODE_ENV === "production") {
    console.error("[MOCK AI SERVER] Refusing to start in production environment.");
    process.exit(1);
  }
  const port = Number(process.env.MOCK_AI_PORT ?? 8000);
  const server = createMockAiServer();
  server.listen(port, () => {
    console.log(`[MOCK AI SERVER - TESTING ONLY] Listening on http://localhost:${port}`);
  });
}

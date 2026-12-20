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
      "/internal/v1/interview/questions",
      "/internal/v1/interview/next-question",
      "/internal/v1/interview/reports"
    ]);

    if (req.method !== "POST" || !req.url || !supportedPaths.has(req.url)) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { code: "NOT_FOUND", message: "Not found" } }));
      return;
    }

    const authHeader = req.headers.authorization;
    if (authHeader !== `Bearer ${expectedKey}`) {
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

      if (req.url === "/internal/v1/interview/questions") {
        const total = Math.min(Math.max(Number(body.total_questions ?? 3), 1), 10);
        const targetRole = String(body.target_role ?? "Kandidat");
        const questions = Array.from({ length: total }, (_, idx) => ({
          turn_order: idx + 1,
          question_text: `[Mock AI Question ${idx + 1}] Ceritakan pengalamanmu yang relevan untuk posisi ${targetRole}.`,
          question_type: idx === 0 ? "introduction" : "experience",
          level: "entry",
          probes: ["Apa peran spesifikmu?", "Apa hasil yang dicapai?"],
          competency_tags: ["star", "communication"],
          question_version: "mock-ai-q-v1",
          is_follow_up: false
        }));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            request_id: requestId,
            questions,
            model_manifest_version: "mock-ai-model-v1",
            prompt_version: "mock-q-prompt-v1"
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

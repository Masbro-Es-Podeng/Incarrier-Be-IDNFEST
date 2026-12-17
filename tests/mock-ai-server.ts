import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

/**
 * Standalone Mock HTTP Server for LOCAL / AUTOMATED TESTING ONLY.
 * Strictly separated from production backend code (`src/services/ai-service.client.ts`).
 * Simulates the external FastAPI AI/ML service contract: POST /internal/v1/evidence-extractions.
 */
export function createMockAiServer(options: { expectedApiKey?: string } = {}) {
  const expectedKey = options.expectedApiKey ?? process.env.AI_SERVICE_API_KEY ?? "test-ai-key";

  return createServer((req: IncomingMessage, res: ServerResponse) => {
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", mode: "test_mock" }));
      return;
    }

    if (req.method !== "POST" || req.url !== "/internal/v1/evidence-extractions") {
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

      const transcript = String(body.transcript ?? "");
      const requestId = String(body.request_id ?? "mock-req");
      const modelManifestVersion = String(body.model_manifest_version ?? "evidence-model-fixture-v1");

      if (transcript.includes("[[MOCK_TIMEOUT]]")) {
        // Hold connection longer than client timeout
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

      // Extract real sentences/segments from the submitted transcript so quotes are verbatim substrings
      const sentences = transcript
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 10);

      const pick = (idx: number) => sentences[idx] ?? sentences[0] ?? transcript.slice(0, Math.min(40, transcript.length));

      const makeFound = (dimension: string, quoteText: string, confidence: number, rationale: string) => {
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
  const port = Number(process.env.MOCK_AI_PORT ?? 8000);
  const server = createMockAiServer();
  server.listen(port, () => {
    console.log(`[MOCK AI SERVER - TESTING ONLY] Listening on http://localhost:${port}`);
  });
}

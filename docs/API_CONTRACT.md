# API Contract & Integration Map

Status: contract blueprint. Existing paths are identified as such; proposed paths require review and implementation.

## 1. Contract principles

1. FE calls BE only. AI service is not exposed to FE.
2. BE validates every FE request with Zod and maps to AI Pydantic contract.
3. BE derives `user_id` from session, not request body.
4. BE owns resource IDs, target/session snapshots and provenance.
5. AI request/response schema is versioned and strict.
6. `ui_locale` and `interview_locale` are separate. Initial allowlist: `id-ID`, `en-US`.
7. `experience_level` is allowlisted: `entry`, `junior`, `intermediate`, `senior`; unknown values must be rejected, not silently mapped.
8. AI results are validated and persisted before being treated as application state.
9. Every response includes request ID/error shape consistently.
10. FE does not receive answer keys, HMAC tokens, internal credentials or prompt internals.

## 2. Existing integration surface found

### FE → BE routes

The FE learning client currently references:
- `GET /api/v1/learning/path`
- `GET /api/v1/learning/worlds/:worldKey`
- `GET /api/v1/learning/lessons/:lessonKey`
- `POST /api/v1/learning/lessons/:lessonKey/runs`
- run/activity/result endpoints under `/api/v1/learning/*`

The FE interview feature calls the target/interview/session/report flows under `/api/v1/interview-targets`, `/api/v1/interview`, and report routes. Preserve working routes until replacement paths are tested.

### BE → AI routes already represented in client

`src/services/ai-service.client.ts` includes strict schemas and client functions for:
- `/internal/v1/evidence-extractions`
- `/internal/v1/interview/next-question`
- `/internal/v1/interview/reports`

### AI routes that exist but lack BE client integration found in audit

- `/internal/ai/v1/coaching/review`
- `/internal/ai/v1/coaching/summary`
- `/internal/ai/v1/coaching/instructor`
- `/internal/ai/v1/tracking/analyze`
- `/internal/ai/v1/assessment/realtime`
- `/internal/ai/v1/assessment/realtime/ws`
- `/internal/ai/v1/learning-path/generate`
- `/internal/ai/v1/learning-path/grade-test`

## 3. Proposed public BE contracts

Names below are proposals, not claims that routes already exist. Prefer adapting existing endpoints if their current schema covers the use-case.

### 3.1 `GET /api/v1/me`

**Purpose:** authoritative browser session + minimal profile + route state.

Example shape:

```json
{
  "data": {
    "user": { "id": "...", "name": "...", "email": "...", "role": "user" },
    "profile": {
      "onboarding_completed_at": "...",
      "candidate_stage": "early_career",
      "ui_locale": "id-ID"
    },
    "routing": {
      "onboarding_done": true,
      "next_step": "dashboard"
    }
  },
  "meta": { "request_id": "..." }
}
```

Do not add sensitive fields. FE uses this response to route; BE rechecks every API request.

### 3.2 Target API

Keep existing `/api/v1/interview-targets` routes where possible.

Create body:

```json
{
  "role_title": "Product Analyst",
  "experience_level": "entry",
  "interview_focus": "general_behavioral",
  "interview_locale": "id-ID",
  "company_name": null,
  "job_description": null,
  "additional_context": null
}
```

Server fills `user_id`, IDs, timestamps, defaults and validation. Client never chooses owner. `interview_focus` is a product-level enum that BE maps to reviewed question-bank categories; do not pass arbitrary labels through to AI. `ui_locale` is a profile/settings field and is not the interview language.

### 3.2.1 Locale and experience-level contract

- `ui_locale` belongs to user preferences/profile and controls navigation, labels, help text, and settings.
- `interview_locale` belongs to a target/session and controls interview questions, transcripts, coaching, reports, and Learning Path language.
- Initial accepted values are exactly `id-ID` and `en-US`.
- The AI service schema currently accepts generic strings; BE must normalize approved locales explicitly and reject all other values.
- Do not silently map an unsupported locale to Indonesian.
- `experience_level` accepted values are exactly `entry`, `junior`, `intermediate`, `senior`.
- The AI question bank has a separate `level` vocabulary; mapping must be explicit and tested. Do not infer full content coverage from enum support.

### 3.3 Session creation

Keep existing interview session route and use validated target ID.

Conceptual body:

```json
{
  "target_id": "uuid",
  "mode": "text",
  "question_count": 5,
  "interview_locale": "en-US"
}
```

`mode` and `question_count` only if supported end-to-end. BE must clamp config to allowed product limits. `interview_locale` must be allowlisted and may override the target default for this session. Store target/context snapshot and the selected locale at session creation. Convert BCP-47 locale to the AI service language code only at the BE adapter boundary (`id-ID` → `id`, `en-US` → `en`).

### 3.4 Report detail

Existing report endpoint may return these sections when persisted:

```json
{
  "data": {
    "report_id": "uuid",
    "session_id": "uuid",
    "status": "completed",
    "overall_score": null,
    "score_status": "insufficient_evidence",
    "summary": "...",
    "dimension_results": [],
    "strengths": [],
    "gaps": [],
    "answers": [],
    "recommendations": [],
    "provenance": {
      "evaluation_version": "...",
      "rubric_version": "...",
      "model_manifest_version": "..."
    }
  }
}
```

This is a target presentation schema, not the exact current response shape. Preserve exact existing DB response until a migration is planned.

## 4. Proposed learning API contracts

### 4.1 `GET /api/v1/learning/path`

Return status-aware response:

```json
{
  "data": {
    "status": "needs_interview_data",
    "reason": "complete_a_valid_interview_first",
    "active_path": null,
    "library": { "content_version": "...", "items": [] }
  }
}
```

Or when path exists:

```json
{
  "data": {
    "status": "ready",
    "active_path": {
      "id": "uuid",
      "target": { "id": "uuid", "role_title": "Product Analyst" },
      "summary": "...",
      "focus_dimensions": ["action", "result"],
      "evidence_summary": { "valid_answers": 4, "source_reports": 1 },
      "modules": [
        {
          "module_id": "module-1",
          "title": "Menceritakan tindakan pribadi dengan jelas",
          "target_dimension": "action",
          "priority": "high",
          "objective": "...",
          "estimated_minutes": 15,
          "content_refs": ["interview-basics-l01"],
          "practice_tips": ["..."],
          "test_items": [
            { "item_id": "item-1", "test_type": "multiple_choice", "prompt": "...", "options": [] }
          ]
        }
      ]
    }
  }
}
```

FE-visible module items must be redacted. Never include `correct_option_id`, `expected_elements` if they expose answers, `answer_key_token`, internal scoring rubric secrets or model prompt.

### 4.2 Generate path

This should initially be an internal BE orchestration triggered after final report or explicit user action. Do not expose an unrestricted public “generate anything” request.

BE steps:
1. authenticate user;
2. load target and source reports/evaluations by owner;
3. apply eligibility gate;
4. aggregate only valid actual data;
5. map dimensions to AI vocabulary;
6. send AI payload with `redact_answer_keys=true`;
7. validate response;
8. validate content refs and all dimension keys;
9. save snapshot/provenance/token transactionally;
10. return redacted path.

AI request fields currently present include `target_role`, `experience_level`, `language`, `weak_dimensions`, `dimension_scores`, `recurring_mistakes`, `max_modules`, `questions_per_module`, `include_test_types`, `redact_answer_keys`. BE maps only approved `interview_locale` values to the AI service language code (`id-ID` → `id`, `en-US` → `en`). Provenance IDs should be stored by BE; do not assume AI request schema verifies them.

### 4.3 Submit module test

Proposed public body:

```json
{
  "submissions": [
    { "item_id": "item-1", "selected_option_id": "option-b" },
    { "item_id": "item-2", "answer_text": "...", "time_spent_seconds": 95 }
  ]
}
```

Required headers:
- `Idempotency-Key: <unique request key>`

Must not accept:
- full test item definitions;
- correct answer IDs;
- `expected_elements`;
- pass threshold from FE;
- answer key token;
- user ID.

BE loads these details from the persisted learning path snapshot and calls AI grade endpoint.

### 4.4 Module attempt result

Return:
- attempt ID;
- score/status;
- pass threshold and passed only if grade status is scoreable;
- per-item status including `INSUFFICIENT_EVIDENCE`;
- verified quotes when relevant;
- feedback and next recommendation;
- provenance / grader version.

### 4.5 Progress/tracking

FE reads BE `/api/v1/progress/*`. BE may call AI tracking using a server-built timeline.

Input to AI must only contain real, valid chronological entries. If there are too few records, BE returns `insufficient_data` and avoids pretending trend exists.

## 5. AI endpoint mapping

| User-facing function | AI endpoint | BE orchestrator | When |
|---|---|---|---|
| Question adaptation | `/internal/v1/interview/next-question` | Interview service | During session |
| Official evidence score | `/internal/v1/evidence-extractions` | Evaluation service | On answer/finalization per existing lifecycle |
| Session report | `/internal/v1/interview/reports` | Report service | After session completion |
| Review | `/internal/ai/v1/coaching/review` | Coaching service | Report generation/on demand |
| Summary | `/internal/ai/v1/coaching/summary` | Coaching service | After session completion |
| Instructor | `/internal/ai/v1/coaching/instructor` | Coaching service | Individual answer detail/action |
| Realtime | `/internal/ai/v1/assessment/realtime` | Realtime service | Live, optional |
| Path generation | `/internal/ai/v1/learning-path/generate` | Learning service | When eligibility met |
| Grade module | `/internal/ai/v1/learning-path/grade-test` | Learning service | On module submission |
| Tracking | `/internal/ai/v1/tracking/analyze` | Progress service | When enough history exists |

## 6. Standard error contract

Keep current response envelope style and ensure stable codes:

| HTTP | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid client payload. |
| 401 | `UNAUTHORIZED` | No valid session. |
| 403 | `ONBOARDING_REQUIRED` | Session valid, onboarding incomplete. |
| 403 | `FORBIDDEN` | Role/resource policy denies access. |
| 404 | `NOT_FOUND` | Resource missing or deliberately hidden for ownership protection. |
| 409 | `SESSION_ALREADY_FINALIZED` / `IDEMPOTENCY_CONFLICT` | State transition conflict. |
| 422 | `INSUFFICIENT_EVIDENCE` | Domain status; not necessarily an HTTP error if partial report is valid. |
| 429 | `RATE_LIMITED` | Retry after indicated interval. |
| 502/503 | `AI_SERVICE_UNAVAILABLE` | Internal AI dependency unavailable. |
| 500 | `INTERNAL_SERVER_ERROR` | Unexpected server failure. |

Every error includes `request_id`. Do not leak exception stack/provider key/prompt to client.

## 7. Zod/Pydantic schema alignment checklist

Before connecting each AI endpoint:
1. Read the exact Pydantic request/response model.
2. Add BE Zod schema matching required/optional/null semantics exactly.
3. Keep enums in one canonical vocabulary or explicit mapping.
4. Use `.strict()` for outbound/inbound object shapes where appropriate.
5. Add contract tests using representative fixtures generated from schema.
6. Test null, absent, empty, partial and insufficient-evidence cases.
7. Validate numeric ranges and string limits.
8. Attach request ID and deadline/timeout.
9. Verify error mapping 401/422/429/5xx.
10. Record provider/model/prompt/rubric versions.

## 8. Security checklist

- Private AI API key never leaves BE.
- AI base URL and key are server env only.
- Production startup rejects empty internal key.
- No answer keys in public response.
- No `user_id` trust from AI output.
- No browser-supplied scores.
- Every path, module and test attempt query scopes owner.
- Avoid raw transcript logging and request-body tracing.

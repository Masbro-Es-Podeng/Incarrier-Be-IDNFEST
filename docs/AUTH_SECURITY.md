# Auth & Security Redesign — OAuth Only

Status: Implemented for local/dev & codebase (`T-03` VERIFIED, `T-04` IMPLEMENTED); **staging/production account migration policy still requires approval before rollout**, and live Google OAuth browser E2E requires OAuth credentials.

## 1. Keputusan auth

- Provider awal: **Google OAuth only**.
- Tidak ada email/password sign-up, sign-in, password reset atau verification flow sebagai alur user.
- Better Auth tetap menjadi session manager.
- Browser session menggunakan cookie `HttpOnly`, `Secure` pada HTTPS, `SameSite` yang sesuai deployment, domain/path minimal dan session expiry terkonfigurasi.
- BE adalah sumber kebenaran session dan permission.
- FE tidak menyimpan session token di `localStorage`, `sessionStorage` atau JavaScript-accessible storage.
- Bearer token plugin dihapus jika tidak ada machine client yang benar-benar membutuhkan. Jika ada kebutuhan API machine-to-machine, buat credential khusus untuk service, bukan menggandakan autentikasi browser.

OAuth-only tidak berarti “auth otomatis aman”. OAuth mengurangi pengelolaan password, tetapi route guards, cookie settings, CSRF/origin validation, account linking, session invalidation dan backend authorization tetap wajib.

## 2. Temuan auth aktual

| File | Temuan | Perbaikan |
|---|---|---|
| `FE/src/pages/auth/FormAuth.tsx` | Form email/password dan Google button tersedia bersama. | Ganti menjadi Google-only screen. |
| `FE/src/auth/AuthProvider.tsx` | `masuk`, `daftar`, `masukGoogle`, `keluar` hidup bersama. | Hapus email credential methods; pertahankan Google start, session refresh, logout. |
| `BE/src/config/auth.ts` | `emailAndPassword.enabled: true`, Google provider conditional, bearer plugin aktif. | Disable password, enforce Google config in production, remove bearer plugin jika unused. |
| `BE/src/middleware/auth.ts` | Session lookup exceptions dianggap no session. | 401 hanya saat session memang tidak ada/invalid; dependency error menjadi 5xx. |
| `FE/src/auth/guards.tsx` | `HanyaTamu` tidak menangani status `error`; onboarding guard tidak simetris. | Fail closed + onboarding incomplete-only guard. |
| `BE/src/middleware/guards.ts` | `requireStage` ada tetapi pemakaian tidak ditemukan. | Ganti/pecah sebagai `requireOnboardingComplete`, pasang pada route group core. |
| BE tests | Auth tests membuat akun via email/password + bearer token. | Tambah integration tests OAuth callback/cookie session; test mode boleh punya helper session terkontrol, tetapi jangan mempertahankan password provider produksi hanya demi tests. |

## 3. Account migration — jangan abaikan akun lama

Sebelum password sign-in dimatikan, pilih strategi:

**Opsi A — Google account linking yang aman**
- User lama sign-in dengan Google menggunakan email yang sama.
- Better Auth account linking harus dikonfigurasi dengan kebijakan verifikasi yang aman dan provider terpercaya.
- Pastikan tidak ada auto-link berdasarkan email yang belum verified.
- Uji kasus email berbeda, email belum verified, akun duplikat dan provider callback gagal.

**Opsi B — one-time migration window**
- Pertahankan password login sementara selama periode migrasi terbatas.
- Minta user lama menghubungkan Google melalui session yang sudah diverifikasi.
- Setelah periode berakhir, disable password provider dan endpoint legacy.

**Opsi C — reset/convert account policy**
- User membuat sesi Google baru dan proses support memindahkan data hanya setelah bukti kepemilikan akun diverifikasi.

Jangan menghapus account records, user IDs atau user-owned data pada staging/production agar “auth bersih”. Jangan melakukan auto merge berdasarkan string email semata (`account.accountLinking.disableImplicitLinking = true` diaktifkan di BE).

### 3.1 Pengecualian Khusus Local Development (Disetujui Product Owner — 2026-12-25)

- **Local development testing account reset (Disetujui)**: Seluruh akun lama di database development lokal (`localhost:5432/inkarier`) adalah data testing (`provider_id = 'credential'`). Product Owner menyetujui penghapusan terkontrol atas akun testing lokal tersebut setelah backup pasca-migration `0003`/`0004` diverifikasi (`E:\IDNFEST\backups\inkarier_dev_post_0004_pre_t04_reset_20261225.dump`), agar alamat Google yang sama dapat mendaftar ulang sebagai akun baru saat Google OAuth diuji.
- **Staging/Production Account Migration (BELUM DIPUTUSKAN)**: Keputusan reset testing lokal ini **BUKAN** izin untuk mereset, memindahkan, atau menghapus akun nyata pada staging/production. Rollout staging/production tetap wajib memilih dan menyetujui Opsi A/B/C secara terpisah.

## 4. State machine FE

Canonical status:

```text
INITIAL_LOADING
  ├── GET /me -> 200  => AUTHENTICATED (me loaded)
  ├── GET /me -> 401  => GUEST
  └── GET /me -> 5xx/network => SESSION_UNAVAILABLE

AUTHENTICATED
  ├── onboarding incomplete => ONBOARDING_REQUIRED
  └── onboarding complete   => APP_READY

OAuth
  ├── provider redirect -> callback -> session established -> GET /me
  ├── user cancel/error -> AUTH_ERROR (retry possible)
  └── callback mismatch/invalid state -> fail safely; no partial auth

LOGOUT
  ├── server sign-out invalidates current session
  └── client clears ephemeral cache -> GUEST
```

`SESSION_UNAVAILABLE` bukan `GUEST`. Jangan menampilkan login seolah-olah user logout jika BE sedang down.

## 5. Route access matrix

### FE route behavior

| Route | Guest | Auth + onboarding incomplete | Auth + onboarding complete | Editor/Admin |
|---|---|---|---|---|
| Public pages | Allow | Allow | Allow | Allow |
| `/login` | Allow OAuth | Redirect onboarding | Redirect dashboard | Redirect dashboard |
| `/register` | Redirect `/login` | Redirect onboarding | Redirect dashboard | Redirect dashboard |
| `/onboarding` | Redirect login | Allow | Redirect `/beranda` | Redirect `/beranda` |
| Core app routes | Redirect login | Redirect onboarding | Allow | Allow as normal user |
| `/admin/*` | Redirect/login | Deny/redirect onboarding | 403 unless role permitted | Allow by role |

### BE API behavior

| API class | Guest | Onboarding incomplete | Onboarding complete user | Editor/Admin |
|---|---|---|---|---|
| `GET /health`, API info | Allow (non-sensitive only) | Allow | Allow | Allow |
| Better Auth OAuth endpoints | Allow initiation/callback | N/A | N/A | N/A |
| `/me`, onboarding, profile, consent bootstrap | 401 unless valid session | Allow according policy | Allow | Allow |
| targets/interview/learning/report/progress | 401 | `403 ONBOARDING_REQUIRED` | Allow owner-scoped | Allow as user owner-scoped |
| settings/privacy | 401 | Allow only required pre-onboarding operations; otherwise stage gate | Allow | Allow |
| admin content/rubric/model | 401 | 403 unless role + policy | 403 unless role | Explicit role check |
| AI internal endpoints | Never public | Never public | Never public | Only BE service credential |

Privacy account deletion/export may need to remain available to a logged-in user even if onboarding is incomplete. Decide per endpoint, not by blanket middleware.

## 6. Middleware design in BE

Order:

1. Request ID / logging (without sensitive body).
2. CORS exact allowlist + credentials.
3. Security headers.
4. Rate limits/body size.
5. Better Auth handler for `/api/auth/*`.
6. `requireAuth` on private groups.
7. `requireOnboardingComplete` on core product routes.
8. `requireRole(...)` on admin routes.
9. resource ownership query in service.

### `requireAuth` contract

- `getSession` returns `null` → throw `401 UNAUTHORIZED`.
- `getSession` throws because DB/provider unavailable → propagate typed dependency error and return `500`/`503`, with request ID.
- Never catch all errors and silently convert them to `null`.
- Set normalized auth context only after validated session.
- Role default should not grant privileges. Unknown role maps to least privilege.

### `requireOnboardingComplete`

- Requires `authUser` already populated.
- Reads onboarding state from BE/DB.
- Incomplete → `403 ONBOARDING_REQUIRED` with `routing.next_step` metadata.
- Completed → continue.
- Apply to targets/interview/learning/reports/progress and other core domain routes.
- Do not apply to `/me`, onboarding update, login/OAuth or operations needed to finish onboarding.

### `requireRole`

- Admin endpoints explicitly require `admin` or narrower roles.
- Do not assume FE route hiding is security.
- Editor should not gain admin powers implicitly.
- Role changes audited and never supplied as user-editable profile fields.

## 7. FE route guard behavior

Recommended guards (names may stay localized in code):

- `AuthBootstrap`: waits for `/me` result.
- `GuestOnly`: guest only; authenticated user redirected according to `routing.next_step`; error shows recovery UI.
- `AuthenticatedOnly`: guest → login with return path; session unavailable → retry/error UI.
- `OnboardingOnly`: authenticated + incomplete only; completed → `/beranda`.
- `OnboardingCompleteOnly`: authenticated + completed only; incomplete → `/onboarding`.
- `RoleOnly`: UI convenience for admin routes; BE remains authoritative.

Do not rely on separate guard components with overlapping conditions. A small set of explicit guards is easier to test.

### Return path safety

- Return path must be a same-origin relative path.
- Reject strings starting `//`, URL schemes, encoded external origins and unexpected admin paths if role not allowed.
- Default post-login destination from `/me.routing.next_step`; ignore arbitrary callback supplied by client unless allowlisted.

## 8. OAuth security settings checklist

- Google client ID and secret required in production startup validation.
- `AUTH_SECRET` sufficiently random, unique per environment and not committed.
- `AUTH_BASE_URL` is exact canonical deployment origin.
- `trustedOrigins` and CORS allowlists contain only known FE origins.
- HTTPS required in production; Secure cookie enforced.
- HttpOnly cookie; SameSite chosen based on callback flow and cross-site deployment. Test real browser behavior.
- OAuth `state` and PKCE protections handled by Better Auth/provider integration; do not build homemade OAuth code exchange.
- Callback allowlists prevent open redirects.
- Account linking only for verified email/provider and explicit policy.
- Session lifetime, refresh/rotation and revocation policy documented.
- Logout invalidates server session and clears client cache.
- Rate limit OAuth initiation/callback abuse and suspicious session attempts.
- Do not log authorization code, ID token, access token, refresh token, cookie or session ID.

## 9. Cookie/CSRF considerations

Because browser requests use cookies:
- Keep credentialed CORS restricted to exact known origins.
- Validate `Origin`/`Referer` for state-changing requests where appropriate, alongside Better Auth protections.
- Use SameSite cookie settings compatible with OAuth provider redirect/callback.
- Do not use wildcard CORS with credentials.
- Do not expose auth tokens via custom response headers unless a verified use-case requires it.
- Use anti-CSRF design supported by the chosen auth framework and test it; do not invent a partial token scheme.

## 10. AI service internal security

- AI service endpoints are private network/internal only where possible.
- Require `INTERNAL_API_KEY` for every internal HTTP endpoint.
- In production, blank/missing key must stop application startup or fail health/readiness—not accept all requests.
- BE `AI_SERVICE_API_KEY` and AI `INTERNAL_API_KEY` must match exactly through secret manager/environment.
- Prefer header `X-Internal-API-Key` or existing validated scheme consistently; do not pass key in URL/query.
- WebSocket API key must not be in query string because URLs may be logged; prefer headers where client/server supports.
- Set timeouts, body size limits, transcript length limits and rate limits.
- Do not expose AI service directly to browser.
- Never use hard-coded dev signing secret in production. Validate secret at startup.

## 11. Secrets discovered in uploaded archive

Audit archive includes backend `.env` with populated secret/config values. Nilai tidak ditulis di sini. Jika arsip tersebar di luar lingkungan tepercaya:
- rotate `AUTH_SECRET`;
- rotate database credentials;
- rotate AI internal/API key;
- rotate any mail/provider keys if present;
- invalidate/revoke sessions if incident assessment requires it;
- scrub `.env` from future archives and review git history.

Google OAuth fields in the inspected backend env appear empty; Google OAuth is therefore not configured in that uploaded environment. AI service `.env` was not included, so key parity cannot be confirmed.

## 12. Testing matrix before deploy

| Scenario | Expected |
|---|---|
| Guest opens `/beranda` | Redirect `/login`. |
| Guest calls target API | 401. |
| Authenticated incomplete opens `/beranda` | Redirect `/onboarding`. |
| Authenticated incomplete calls interview API | 403 `ONBOARDING_REQUIRED`. |
| Authenticated incomplete saves onboarding | 200; `/me` reflects complete. |
| Completed user opens `/onboarding` manually | Redirect `/beranda`. |
| Completed user opens `/login` or `/register` | Redirect `/beranda`. |
| Session `/me` returns 401 | Set guest. |
| Session lookup database fails | Show unavailable/error; do not set guest. |
| OAuth callback missing/invalid state | Reject; no session. |
| OAuth provider config missing in production | Application fails readiness/startup. |
| Logout | Server session invalid; later `/me` returns 401. |
| User A requests User B's session/report/path | 404 or policy-consistent denial; no data leakage. |
| User role=user calls admin API | 403. |
| AI request without internal key | 401. |
| AI service production starts without key | Fail fast. |
| Cross-origin untrusted browser request | CORS/CSRF policy blocks. |

## 13. Rollout order

1. Inventory active accounts and identity provider data.
2. Decide migration strategy A/B/C.
3. Add new auth tests around cookie/session and state routing.
4. Configure Google OAuth credentials for staging.
5. Make FE Google-only while legacy provider is temporarily controlled if required.
6. Verify old accounts can recover/link.
7. Disable password sign-up/sign-in endpoints in production.
8. Remove unused Bearer plugin and token response exposure.
9. Enforce onboarding gate BE-side.
10. Revoke/rotate secrets and deploy final cookie policy.

# TRACKER_ITEM — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Satu-satunya file tracker item (D-23). Aturan, legenda, daftar P0/P1/P2, kolom permission, log scope, dan bukti verifikasi.
> **Catatan:** Implementasi file lokal (C-01…C-20 + U-01…U-05) telah dieksekusi setelah permission gate implementasi disetujui. Operasi E-01, E-02, E-03, E-04, dan E-06 telah selesai; **E-05 (DeepSeek nyata) masih menunggu izin terpisah**.

---

## 1. Aturan (D-23)

- ID `PF-001…` **stabil dan berurutan**.
- Kategori kolom **terpisah**.
- **Status ≠ permission**; kolom permission terpisah.
- File `CREATE` oleh **tepat satu item**; item lain `UPDATE`.
- Bukti verifikasi dicatat di sini (bukan di dokumen lain).

---

## 2. Legenda

| Kolom | Nilai |
| --- | --- |
| Status | `Belum` / `Progres` / `Selesai` |
| Permission | `Belum Ada` (default) / `Disetujui` |
| Tipe | `CREATE` / `UPDATE` |
| Bukti | Diisi setelah item selesai |

---

## 3. P0 (MVP)

| ID | Item | Tipe | Status | Permission | Bukti |
| --- | --- | --- | --- | --- | --- |
| PF-001 | Init repo & shell (App.tsx shell minimal) | CREATE | Selesai | Disetujui | `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `.gitignore`, `.env.example`, `src/main.tsx`, `src/App.tsx`, `src/styles/{tokens,app}.css` dibuat; `node --check` + JSON parse OK |
| PF-002 | Dokumentasi 11 dokumen + tracker | CREATE | Selesai | Disetujui | 11 dokumen + tracker dibuat (documentation-only); konsistensi pass lulus |
| PF-003 | Instalasi dependency | CREATE | Selesai | Belum Ada | **E-03** selesai: 250 packages terpasang; `node_modules/` + `package-lock.json` terbentuk (bukti §7). |
| PF-004 | `supabase/config.toml` + `supabase/migrations/0001_init.sql` | CREATE | Selesai | Disetujui | Kedua file dibuat; schema/constraint/index/RLS/revoke sesuai `docs/database.md` |
| PF-005 | Eksekusi migration lokal + verifikasi RLS/constraint | CREATE | Selesai | Disetujui | **E-01** selesai: `supabase start` port 54521–54524, migration `0001_init.sql` applied; tabel `campaigns`+`leads`, RLS enabled keduanya; constraint & index sesuai; hanya `service_role` punya grant (anon/authenticated dicabut) |
| PF-006 | Setup Auth lokal + admin `app_metadata.role` | CREATE | Selesai | Disetujui | **E-02** selesai: `GOtrue` `DISABLE_SIGNUP=true`, `MAILER_AUTOCONFIRM=true`, `JWT_EXP=3600`; 1 akun admin lokal (`app_metadata.role=admin`); login admin 200, kredensial salah 400, token non-admin 403, token invalid/expired 401, signup publik 422; tidak ada jalur self-escalation |
| PF-007 | Backend skeleton (config ESM, errorHandler, helpers, health.test, `.env.test`) | CREATE | Selesai | Disetujui | `config.js` (ESM via `import.meta.url`), `index.js`, `app.js`, `middleware/errorHandler.js` (AppError + envelope), `server/test/helpers.js`, `health.test.js`, `.env.test`, `.env.example` dibuat; `node --check` OK |
| PF-008 | Middleware auth/secret/validate + auth.test | CREATE | Selesai | Disetujui | `auth.js` (D-05: `app_metadata.role`, 401/403), `internalSecret.js` (timing-safe), `validate.js` (Zod → 422) + `auth.test.js` dibuat |
| PF-009 | Campaign API + test | CREATE | Selesai | Disetujui | `routes/campaigns.js`, `services/campaignService.js` (slug unik D-07, auto-active), `schemas/campaign.js` + `campaigns.test.js` dibuat |
| PF-010 | Public Campaign API + test | CREATE | Selesai | Disetujui | `routes/publicCampaign.js` (field publik N-1) + `public-campaign.test.js` dibuat |
| PF-011 | Public Lead API + n8nService + phone + test (whitelist tanpa phone/email) | CREATE | Selesai | Disetujui | `routes/publicLeads.js`, `services/leadService.js`, `n8nService.js` (whitelist D-25), `phone.js` (D-22), `schemas/lead.js` + `public-leads.test.js` dibuat. Change Set A (Defect B): `createPublicLead()` `.select('id, name, message')` agar `buildPayload()` menerima `lead_name`/`lead_message` |
| PF-012 | AI endpoint + test | CREATE | Selesai | Disetujui | `routes/ai.js`, `services/aiService.js` (DeepSeek, timeout 30s, 502), `schemas/ai.js` + `ai.test.js` dibuat; panggilan nyata = **E-05** |
| PF-013 | Leads API + test (search name/phone/phone_normalized, meta.campaign_options) | CREATE | Selesai | Disetujui | `routes/leads.js`, `services/leadsQueryService.js` (ilike terpisah, tanpa `.or()`, escape `\ % _`), `schemas/leadsQuery.js` + `leads.test.js` dibuat |
| PF-014 | Dashboard API + test | CREATE | Selesai | Disetujui | `routes/dashboard.js`, `services/dashboardService.js` + `dashboard.test.js` dibuat |
| PF-015 | Internal callback API + test (state machine, replay 409) | CREATE | Selesai | Disetujui | `routes/internal.js`, `handleCallback` (D-13/N-2 idempoten), `schemas/internal.js` + `internal.test.js` dibuat |
| PF-016 | n8n Docker + workflow JSON | CREATE | Selesai | Disetujui | **E-04 selesai**: container `propflow-n8n` (image `n8nio/n8n:2.50.3`, loopback `127.0.0.1:5679`, volume `propflow-n8n`), workflow follow-up active (ID workflow tidak dipublikasikan), webhook `POST /lead-followup`, credential Header Auth `propflow-internal` (`X-Internal-Secret`; secret tidak di env/payload/execution data). Change Set A: expression `$json.body.*`, wiring error-output benar; happy path A1–A7 PASS (IZIN-E5) |
| PF-017 | Session/auth/routing frontend (App.tsx UPDATE routing) | UPDATE | Selesai | Disetujui | `src/App.tsx` routing + `lib/{supabaseClient,auth,apiClient,format,phone}.ts` + `components/ProtectedRoute.tsx` dibuat |
| PF-018 | Admin layout + shared components | CREATE | Selesai | Disetujui | `AdminLayout`, `Sidebar`, `SummaryCard`, `DataTable`, `IconButton`, `ConfirmDialog`, `StateView` dibuat |
| PF-019 | Campaigns UI | CREATE | Selesai | Disetujui | `CampaignsPage.tsx` (list/create/edit/deactivate + ConfirmDialog) dibuat |
| PF-020 | AI Caption UI | CREATE | Selesai | Disetujui | `AiCaptionPage.tsx` (generate → edit → save via `PATCH generated_caption`) dibuat |
| PF-021 | Leads UI | CREATE | Selesai | Disetujui | `LeadsPage.tsx` (search/filter + `meta.campaign_options`) dibuat |
| PF-022 | Lead Detail UI | CREATE | Selesai | Disetujui | `LeadDetailPage.tsx` dibuat |
| PF-023 | Dashboard UI | CREATE | Selesai | Disetujui | `DashboardPage.tsx` (SummaryCard + recent_leads[5]) dibuat |
| PF-024 | Public Campaign Page + PrivacyNotice (tanpa AdminLayout) | CREATE | Selesai | Disetujui | `PublicCampaignPage.tsx` (Design Reference A) + `PrivacyNotice.tsx` (D-20) dibuat |
| PF-025 | Konsolidasi 10 security test | CREATE | Selesai | Disetujui | `security.test.js` — 10 security test sesuai `docs/security.md` §7 |
| PF-026 | API integration happy path (supertest, mock eksternal) | CREATE | Selesai | Disetujui | `integration-happy-path.test.js` — 1 happy path (create campaign → public lead → webhook → callback → dashboard/leads) |
| PF-027 | Verifikasi manual browser + grep secret | CREATE | Progres | Disetujui | Statis PASS: `node --check`, JSON parse, grep secret bersih, tanpa `innerHTML`/`dangerouslySetInnerHTML`, tanpa `.or(`. Manual/browser **PASS (owner-confirmed)**: A–E (Leads list, Search, Filter campaign & status, Lead detail, Dashboard); create campaign via UI (D-1) & deactivate via ConfirmDialog; public endpoint active 200 / inactive & unknown 404; submit valid B1/B2 via endpoint (payload D-25 8 field tanpa phone/email). **IZIN-S1: S1-1 s.d. S1-8 PASS** (owner-confirmed): protected routes, wrong credentials, public campaign active/inactive/unknown, validasi phone invalid tanpa lead submission, admin login, AI Caption UI validation (Generate disabled sebelum campaign dipilih; Generate enabled setelah campaign dipilih), DevTools secret exposure check, sign out + protected routes setelah logout. **PF-027 tetap Progres karena masih terdapat skenario verifikasi manual yang belum selesai. E-05 (DeepSeek nyata) merupakan gate terpisah dan belum selesai.** Sisa skenario manual: visual success state halaman publik; visual XSS; loading/empty/error states (klasifikasi prioritas tetap: ditunda post-MVP). Detail: §7.2 |
| PF-028 | Finalisasi tracker & README | UPDATE | Selesai | Disetujui | `TRACKER_ITEM.md` + `README.md` §8 diperbarui |
| PF-029 | Rate limiter in-memory (BERSYARAT, TIDAK aktif — D-19=P1) | — | Nonaktif | — | D-19 → P1 PF-102; tidak diimplementasikan di P0 |

---

## 4. P1 (tidak naik ke P0)

| ID | Item | Status | Permission |
| --- | --- | --- | --- |
| PF-101 | Manual retry follow-up | Belum | Belum Ada |
| PF-102 | Rate limiting (public lead + AI) | Belum | Belum Ada |
| PF-103 | Honeypot | Belum | Belum Ada |
| PF-104 | Pagination | Belum | Belum Ada |
| PF-105 | Logging keamanan tanpa PII | Belum | Belum Ada |
| PF-106 | Polesan UI | Belum | Belum Ada |
| PF-107 | Perluasan test | Belum | Belum Ada |
| PF-108 | Perbaikan pencarian/filter lanjutan | Belum | Belum Ada |

---

## 5. P2 (future)

| ID | Item |
| --- | --- |
| PF-201 | Pengiriman pesan aktual |
| PF-202 | Social publishing |
| PF-203 | Scheduling |
| PF-204 | AI qualification |
| PF-205 | RAG/multi-agent |
| PF-206 | Outbox/durable retry |
| PF-207 | Analytics |
| PF-208 | Galeri multi-foto |
| PF-209 | Payments/booking/maps |
| PF-210 | Multi-tenancy |
| PF-211 | Microservices/K8s/Redis/production hosting |

---

## 6. Log Scope

- Scope P0/P1/P2 tetap mengikuti `PRD.md` §3 dan `docs/decisions.md`.
- Perubahan scope harus tercatat di `docs/decisions.md` dahulu.
- Implementasi tidak mengubah keputusan CONFIRMED; 10 security test + 1 API integration happy path dipertahankan.

---

## 7. Bukti Verifikasi

Verifikasi statis (read-only, tanpa `npm install`/Supabase/Docker/DeepSeek):

- `node --check` pada seluruh `server/src/**/*.js` dan `server/test/**/*.js` → **OK** (26 source + 12 test).
- `JSON.parse` pada `package.json`, `tsconfig.json`, `n8n/workflow-lead-followup.json` → **OK**.
- Grep secret: secret keys (`SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, `N8N_SHARED_SECRET`, `VITE_SUPABASE_ANON_KEY`) kosong di `.env.example` → **OK**.
- Tanpa `dangerouslySetInnerHTML`/`innerHTML` di `src` → **OK** (hanya komentar di test).
- Tanpa `.or(` interpolasi di `server/src` (pencarian ilike terpisah) → **OK**.
- Total file proyek: 86 (termasuk 11 dokumen + checkpoint).

Verifikasi runtime (migration RLS live, browser manual, n8n, DeepSeek) **menunggu** izin terpisah E-01/E-02/E-04/E-05. *(update: E-01, E-02, E-04 selesai; tersisa verifikasi browser manual & E-05 — lihat §7.1)*

### Verifikasi lokal (setelah E-03)

- `npm test` (Vitest): **52/52 test lulus** (11 file) — termasuk **10 security test** + **1 API integration happy path**. (Catatan historis: 50/50 sebelum Change Set A.)
- `npx tsc --noEmit`: **bersih** (0 error).
- `npm run build` (Vite + Tailwind v4): **berhasil** (95 modul; `dist/` terbentuk, gitignored).
- Perbaikan 2 assertion test (bukan source app): `leads.test.js` (mock select kolom `campaign_options`) dan `security.test.js` #9 (regex case-insensitive untuk RLS).

### Log operasi terpisah (E-xx)

| Gate | Operasi | Status | Bukti |
| --- | --- | --- | --- |
| E-06 | `git init -b main` (lokal) | Selesai | Branch `main` dibuat; `.git` ada; tanpa commit; `.gitignore` mengabaikan `.env`, `server/.env`, `server/.env.test` (terverifikasi `git check-ignore`) |
| E-03 | `npm install` | Selesai | 250 packages terpasang; `node_modules/` + `package-lock.json` terbentuk; versi kunci: express 4.22.3, vitest 2.1.9, react 18.3.1, tailwindcss 4.3.5, @supabase/supabase-js 2.120.1, zod 3.25.76, supertest 7.3.2 |
| E-01 | `supabase start` + migration + verifikasi RLS lokal | Selesai | Port 54521–54524; migration `0001_init.sql` applied; `supabase status` OK; RLS: anon → 401/`42501`, authenticated JWT → 403/`42501`, service_role → 200 `[]`; container/volume `*_propflow` dibuat |
| E-02 | Auth lokal + akun admin `app_metadata.role` | Selesai | `.env` + `server/.env` dibuat (gitignored); 1 admin lokal; verifikasi: login 200, wrong creds 400, non-admin 403, invalid/expired 401, signup 422, self-escalation ditolak; `npm test` 50/50 (historis saat E-02; terkini 52/52); backend :3001 + frontend :5173 jalan |
| E-04 | n8n Docker + workflow + integrasi | Selesai | Container `propflow-n8n` (loopback `127.0.0.1:5679`), workflow follow-up active (ID workflow tidak dipublikasikan), credential Header Auth `propflow-internal`; rangkaian verifikasi IZIN-E → IZIN-E5 (lihat §7.1); happy path A1–A7 PASS |
| E-05 | DeepSeek nyata (generate, edit, save) | Belum | Belum selesai. Catatan: percobaan Generate saat IZIN-S1 (di luar scope read-only) menampilkan `AI caption generation failed`; hasil pengujian integrasi AI belum berhasil (bagian E-05), bukan kegagalan S1-6. |

Prasyarat E-01: Supabase CLI terpasang sebagai devDependency `supabase@^2.122.1` (via `npm install supabase@^2.122.1 --save-dev`; `npx supabase --version` = 2.122.1). Docker Desktop harus berjalan sebelum `supabase start`.

### Catatan perubahan port Supabase (Opsi A)

Karena stack `englishCourse` menempati port default 54321–54324, PropFlow direlokasi ke port **54521–54524** (disetujui owner, Opsi A):

- API `54521` · DB `54522` · Studio `54523` · Inbucket `54524`.
- File diperbarui: `supabase/config.toml`, `.env.example`, `server/.env.example`, `server/.env.test`, `README.md`, `server/src/config.js`, `src/lib/supabaseClient.ts`.
- Bukti historis di atas (mis. `Studio :54323` pada PF-006) dipertahankan apa adanya; catatan ini mencatat port aktif terbaru.
- `PROPFLOW_CHECKPOINT.md` dipertahankan tanpa perubahan.

### 7.1 Change Set A (Defect A & B) dan Verifikasi E-04

**Change Set A (disetujui & diimplementasikan):**
- **Defect A** — expression workflow n8n memakai `$json.body.*` (output Webhook n8n 2.50.3 menaruh payload di `body`); `$json.draft_message` tetap (output Build Draft).
- **Defect B** — `server/src/services/leadService.js` `createPublicLead()` memakai `.select('id, name, message')` sehingga `buildPayload()` menerima `lead_name` & `lead_message` (D-25).
- Credential binding (`propflow-internal`, `httpHeaderAuth`, header `X-Internal-Secret`) dan wiring (`Callback Processed` error-output → `Callback Failed`) dipertahankan.
- Regression test setelah Change Set A: **52/52 PASS** (11 file; +2 test kontrak statis workflow di `public-leads.test.js`).

**Rangkaian verifikasi E-04:**

| Tahap | Hasil |
| --- | --- |
| IZIN-E | Pengujian awal → menemukan **2 defect** (payload 7 field tanpa `lead_name`; workflow membaca `$json` top-level); STOP tanpa perbaikan |
| IZIN-E2 | Re-import workflow dengan ID dipertahankan, aktivasi/publish, tanpa duplikat, credential & wiring utuh |
| IZIN-E3 | Re-run → defect workflow teratasi; tersisa **1 defect** karena proses backend belum memuat source terbaru (proses backend lama) |
| IZIN-E4 | Restart backend `:3001` berhasil; health 200; source terbaru termuat |
| IZIN-E5 | **Happy path A1–A7 PASS**; regression test **52/52 PASS**; fixture dibersihkan (sisa 0) |

**Bukti happy path final (IZIN-E5):** public lead → HTTP 201; callback → `processed`; `follow_up_message` tersimpan; payload n8n tepat 8 field (`lead_id, lead_name, lead_message, property_name, location, price, currency, callback_url`); `lead_name` & `lead_message` terisi benar; tanpa `phone`/`phone_normalized`/`email`; n8n execution `success`.

**Status:** E-04 **Selesai / PASS**. E-05 (DeepSeek nyata: generate, edit, save) belum selesai — gate terpisah. Production infrastructure tetap **NOT DECIDED (D-27)** — tidak ada klaim production-ready/deployment.

### 7.2 PF-027 — Progress Verifikasi Manual (owner-confirmed)

**PASS (dikonfirmasi owner, manual browser):**
- **A. Leads list** (`/leads`) — 2 lead fixture tampil, kolom sesuai, status `processed`.
- **B. Search** — `PF027` (2), `Minimal` (1), `Full` (1), `6281200` (2), `zzz-tidak-ada` (0 → "No data").
- **C. Filter campaign & status** — campaign options 2 (urut nama asc), filter campaign/status & kombinasi sesuai; pending/failed → "No data".
- **D. Lead detail** (`/leads/:id`) — data sesuai (email/message `—` untuk B1; terisi untuk B2), campaign nested, follow-up message.
- **E. Dashboard** — Total Leads 2, Active Campaigns 1, Processed 2, Pending 0, recent leads 2 (terbaru di atas), navigasi kartu benar.

**Bukti lain yang sudah PASS:**
- D-1 create campaign via UI (`/campaigns/new`) + deactivate via ConfirmDialog (status `inactive`, hilang dari daftar active).
- Public endpoint: active `promo-rumah-minimalis-jakarta` → 200 (8 field publik, tanpa field internal); `promo-apartemen-bandung` (inactive) & slug tak dikenal → 404 `Campaign not found`.
- Submit valid B1 (minimal) & B2 (lengkap) via endpoint public: 201; `pending` → `processed`; `follow_up_message` terisi; email/message NULL vs terisi sesuai input; `phone_normalized = phone`; n8n execution `success`; payload webhook tepat 8 field D-25 tanpa phone/email.
- Statis: tanpa vektor XSS (`innerHTML`/`dangerouslySetInnerHTML`), grep secret bersih di `src` & `dist`, `VITE_*` hanya variabel publik.

**IZIN-S1 — Verifikasi Manual Sesi 1 (read-only, tanpa mutasi DB):**
- **S1-1: PASS** — Protected routes.
- **S1-2: PASS** — Wrong credentials.
- **S1-3: PASS** — Public campaign active/inactive/unknown.
- **S1-4: PASS** — Invalid phone validation tanpa lead submission.
- **S1-5: PASS** — Admin login.
- **S1-6: PASS** — AI Caption UI validation: Generate disabled sebelum campaign dipilih; Generate enabled setelah campaign dipilih.
- **S1-7: PASS** — DevTools secret exposure check.
- **S1-8: PASS** — Sign out dan protected routes setelah logout.

**Catatan E-05:** setelah campaign dipilih, owner sempat menjalankan Generate dan UI menampilkan `AI caption generation failed`. Ini bukan kegagalan S1-6; dicatat sebagai hasil pengujian integrasi AI yang belum berhasil dan merupakan bagian E-05.

**Belum terverifikasi / sisa (manual):**
- Visual success state halaman publik.
- Visual XSS.
- Loading/empty/error states (klasifikasi prioritas sebelumnya: ditunda post-MVP).

**Status PF-027/E-05:** PF-027 tetap Progres karena masih terdapat skenario verifikasi manual yang belum selesai. E-05 (DeepSeek nyata) merupakan gate terpisah dan belum selesai.

**Fixture lead:** telah **dihapus** melalui **IZIN-3C** (lihat §7.3); total leads kini **0**.

### 7.3 IZIN-3C — Cleanup 2 Lead Fixture (Selesai)

- **Pre-check (read-only) PASS:** kedua lead fixture ada & sesuai (nama + campaign fixture), total leads = 2, campaigns = 2 (active/inactive), n8n executions = 5.
- **DELETE by exact ID (tanpa bulk; ID tidak dipublikasikan):**
  - Fixture `PF027 Test Minimal` → **HTTP 204**
  - Fixture `PF027 Test Full` → **HTTP 204**
- **Post-verification PASS:** kedua ID tidak ditemukan (`[]`); **total leads = 0**; campaigns **tidak berubah** (2: `promo-rumah-minimalis-jakarta` active, `promo-apartemen-bandung` inactive); n8n execution history tetap **5**; workflow & credential tidak berubah; public endpoint tetap active **200** / inactive **404**; backend health 200; `propflow-n8n` tetap Up.
- Tidak ada perubahan source/config/service/file.
- **Campaign fixture (IZIN-2A) tetap ada** (`promo-rumah-minimalis-jakarta` active, `promo-apartemen-bandung` inactive) — tidak termasuk cleanup IZIN-3C.
- **PF-027 tetap `Progres`** (status tidak diubah): manual A–E PASS; IZIN-S1 S1-1 s.d. S1-8 PASS (owner-confirmed); sisa skenario manual: visual success state halaman publik, visual XSS, loading/empty/error states (klasifikasi prioritas tetap). **PF-027 tetap Progres karena masih terdapat skenario verifikasi manual yang belum selesai. E-05 (DeepSeek nyata) merupakan gate terpisah dan belum selesai.** **D-27 tetap NOT DECIDED**.

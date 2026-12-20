# README — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Prasyarat, katalog env (tanpa nilai), setup Local Stack, n8n Docker, DeepSeek key, dan perintah dev/test.
> **Catatan:** Implementasi lokal MVP telah dibuat; status verifikasi terkini ada di §8 dan `docs/project-tracking/TRACKER_ITEM.md`.

---

## 1. Tentang

PropFlow — Property Lead Management & AI Marketing Automation System.

- Admin mengelola campaign, generate AI caption, dan memantau leads.
- Publik melihat campaign page dan mengisi form lead.
- Scope lengkap: `PRD.md`.

---

## 2. Prasyarat

| Alat | Versi terverifikasi | Catatan |
| --- | --- | --- |
| Node.js | `v22.22.3` | |
| npm | `10.9.8` | |
| Docker | `29.9.2` | Untuk n8n |
| Supabase CLI | **belum terpasang** | Install = izin terpisah |

---

## 3. Katalog Environment (tanpa nilai)

### `server/.env`

```env
SUPABASE_URL=http://127.0.0.1:54521
SUPABASE_SERVICE_ROLE_KEY=<dari supabase status>
AI_BASE_URL=https://api.deepseek.com/v1
AI_MODEL=deepseek-chat
AI_API_KEY=<deepseek>
N8N_WEBHOOK_URL=http://localhost:5679/webhook/lead-followup
N8N_WEBHOOK_TIMEOUT_MS=5000
N8N_SHARED_SECRET=<generate>
INTERNAL_CALLBACK_URL=http://host.docker.internal:3001/api/internal/followups/result
PORT=3001
CORS_ORIGIN=http://localhost:5173
```

### root `.env`

```env
VITE_SUPABASE_URL=http://127.0.0.1:54521
VITE_SUPABASE_ANON_KEY=<dari supabase status>
VITE_API_BASE_URL=http://localhost:3001
```

---

## 4. Setup Supabase Local Stack (D-26)

```bash
supabase init
supabase start
supabase db push
supabase status
```

- Studio: `http://localhost:54523`.
- `SUPABASE_URL` = `http://127.0.0.1:54521`.
- `SUPABASE_SERVICE_ROLE_KEY` & `VITE_SUPABASE_ANON_KEY` diambil dari `supabase status`.
- Verifikasi RLS memakai anon/authenticated key (bukan hanya service role).

---

## 5. Setup n8n Docker (PropFlow)

> Container & volume khusus PropFlow (`propflow-n8n`), image di-pin `n8nio/n8n:2.50.3`,
> publish **loopback saja** `127.0.0.1:5679` (port 5678 dipakai project lain).
> Secret callback tidak ditaruh di env container: disimpan sebagai credential n8n
> terenkripsi (Header Auth `X-Internal-Secret`) dan diimpor via CLI.

```bash
docker run -d --name propflow-n8n \
  -p 127.0.0.1:5679:5678 \
  -e N8N_SECURE_COOKIE=false \
  -v propflow-n8n:/home/node/.n8n \
  n8nio/n8n:2.50.3
```

Import credential Header Auth dan workflow, lalu aktifkan (nilai secret =
`N8N_SHARED_SECRET` di `server/.env`, jangan ditampilkan):

```bash
# credential sementara (hapus setelah import)
docker cp <cred-file>.json propflow-n8n:/tmp/propflow-cred.json
docker exec propflow-n8n n8n import:credentials --input=/tmp/propflow-cred.json --decrypted
docker exec propflow-n8n rm -f /tmp/propflow-cred.json

# workflow
docker cp n8n/workflow-lead-followup.json propflow-n8n:/tmp/wf.json
docker exec propflow-n8n n8n import:workflow --input=/tmp/wf.json
docker exec propflow-n8n n8n update:workflow --id=<workflow-id> --active=true
docker exec propflow-n8n rm -f /tmp/wf.json
docker restart propflow-n8n
```

- Backend `N8N_WEBHOOK_URL=http://localhost:5679/webhook/lead-followup`.
- Lifecycle khusus PropFlow: `docker stop|start|restart propflow-n8n`, `docker logs propflow-n8n`.
- Linux membutuhkan `--add-host=host.docker.internal:host-gateway` agar callback mencapai host.
- Jangan menyentuh container/volume project lain (mis. `roamly-n8n`).

---

## 6. DeepSeek Key

- Set `AI_API_KEY` di `server/.env` (jangan pernah di `VITE_*`).
- Model `deepseek-chat`, endpoint OpenAI-compatible.

---

## 7. Perintah Dev / Test

```bash
npm install                 # dependency (E-03 selesai)

# Backend
npm run dev:server          # Express di :3001 (menjalankan node server/src/index.js)

# Frontend
npm run dev                 # Vite di :5173

# Test
npm test                    # Vitest + supertest
```

---

## 8. Status Proyek

- **Tahap saat ini:** implementasi file lokal selesai (C-01…C-20 + U-01…U-05); operasi terpisah **E-01, E-02, E-03, E-04, E-06 selesai**.
- **Source, config, migration SQL, workflow n8n, dan test** telah dibuat di `src/`, `server/`, `supabase/`, `n8n/`.
- **E-04 (n8n) Selesai / PASS** — container `propflow-n8n` (loopback `127.0.0.1:5679`, volume `propflow-n8n`), workflow follow-up active (ID workflow tidak dipublikasikan), webhook `POST /lead-followup`, credential Header Auth `propflow-internal`; happy path A1–A7 PASS; payload tepat 8 field (D-25) dengan `lead_name`/`lead_message` benar, tanpa phone/email; callback → `processed` + `follow_up_message` tersimpan; regression test **52/52 PASS**.
- **E-05 (DeepSeek nyata: generate, edit, save) belum selesai** — gate terpisah. Catatan: percobaan Generate saat IZIN-S1 (di luar scope read-only) menampilkan `AI caption generation failed`; dicatat sebagai hasil pengujian integrasi AI yang belum berhasil (bagian E-05), bukan kegagalan S1-6.
- **PF-027 (verifikasi manual browser) — Progres** (owner-confirmed): PASS A–E (Leads list, Search, Filter campaign & status, Lead detail, Dashboard); create campaign via UI (D-1) & deactivate via ConfirmDialog; public endpoint active 200 / inactive & unknown 404; submit valid B1/B2 via endpoint (payload D-25 8 field). **IZIN-S1: S1-1 s.d. S1-8 PASS** (owner-confirmed): protected routes, wrong credentials, public campaign active/inactive/unknown, validasi phone invalid tanpa lead submission, admin login, AI Caption UI validation (Generate disabled sebelum campaign dipilih; Generate enabled setelah campaign dipilih), DevTools secret exposure check, sign out + protected routes setelah logout. **PF-027 tetap Progres karena masih terdapat skenario verifikasi manual yang belum selesai. E-05 (DeepSeek nyata) merupakan gate terpisah dan belum selesai.** Sisa skenario manual: visual success state halaman publik; visual XSS; loading/empty/error states (klasifikasi prioritas tetap: ditunda post-MVP). Detail: tracker §7.2. Cleanup fixture lead selesai (IZIN-3C: 2 lead dihapus, total leads **0**; campaigns tetap 2: active/inactive).
- **Production infrastructure: NOT DECIDED (D-27)** — belum ada deployment/production-ready.
- Tracker item (status + bukti): `docs/project-tracking/TRACKER_ITEM.md`.

---

## 9. Riwayat Change Set Implementasi (Sudah Dieksekusi)

> Change set historis: **C-01…C-20 + U-01…U-05 telah dieksekusi** (lihat §8); operasi tersisa: **E-05 (DeepSeek nyata)** — gate terpisah.

### Dependency (PF-003)

react · react-dom · react-router-dom · vite · @vitejs/plugin-react · typescript · express · cors · dotenv · @supabase/supabase-js · zod · vitest · supertest · tailwindcss · @tailwindcss/vite

Tanpa browser automation, tanpa SDK AI, tanpa jsonwebtoken.

### Operasi terpisah (izin sendiri-sendiri)

| ID | Operasi |
| --- | --- |
| E-01 | Migration lokal (`supabase start` / `db push`) |
| E-02 | Setup Auth lokal (Studio localhost:54523, `app_metadata.role`, signup off) |
| E-03 | `npm install` |
| E-04 | Docker n8n (pull/run/import + credential Header Auth terenkripsi `propflow-internal`, header `X-Internal-Secret`) |
| E-05 | DeepSeek nyata |
| E-06 | Git init lokal |

> Status (update): E-01, E-02, E-03, E-04, E-06 **selesai**; E-05 (DeepSeek nyata: generate, edit, save) belum selesai — gate terpisah. Detail bukti: `docs/project-tracking/TRACKER_ITEM.md` §7/§7.1.

### Change set (ringkas)

- **C-01…C-20** (source, config, migration, workflow, test)
- **U-01…U-05** (UPDATE app.js/App.tsx/README/tracker/package.json)

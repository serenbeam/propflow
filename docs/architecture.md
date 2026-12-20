# Architecture — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Batas komponen, struktur folder (current), peta file, data flow, dan navigasi.
> **Catatan:** Struktur dan file yang disebut di sini telah diimplementasikan; status verifikasi terkini merujuk `README.md` §8 dan `docs/project-tracking/TRACKER_ITEM.md`.

---

## 1. Gaya Arsitektur

**Modular Monolith with Thin Express API Layer.**

- **React SPA** (UI + Supabase Auth client) → **Express** (authN/authZ, validasi Zod, domain logic, koordinasi Supabase/n8n/AI) → **Supabase Local Stack** (Postgres + Auth) + **n8n Docker** + **DeepSeek API**.
- Express = lapisan autentikasi/otorisasi **utama**.
- **Service Role Key** (bypass RLS) hanya ada di server.
- **RLS + REVOKE** = defense in depth (lihat `docs/security.md`).
- **Public Campaign Page berada di luar AdminLayout** (layout sendiri, tanpa Sidebar).

---

## 2. Batas Komponen

| Komponen | Tanggung jawab | Tidak bertanggung jawab |
| --- | --- | --- |
| React SPA | Render UI, session (Supabase client), panggil API, navigasi | Validasi otoritatif, akses langsung DB |
| Express API | AuthN/AuthZ (JWT), validasi Zod, domain logic, koordinasi Supabase/n8n/AI | Rendering UI |
| Supabase Local Stack | Postgres (data), Auth (JWT + admin role) | Otorisasi bisnis (dilakukan Express) |
| n8n Docker | Terima webhook, buat draft follow-up, callback hasil | Menyimpan data, pengiriman pesan aktual |
| DeepSeek API | Generate teks caption (3 bagian) | Menyimpan data, menerima PII lead |

---

## 3. Struktur Folder (current)

```text
propFlow/
├── AGENTS.md · README.md · PRD.md · .gitignore · .env.example
├── package.json · index.html · vite.config.ts · tsconfig.json
├── docs/{architecture,database,api,security,integrations,design-references,decisions}.md
│   └── project-tracking/TRACKER_ITEM.md
├── supabase/config.toml · supabase/migrations/0001_init.sql
├── n8n/workflow-lead-followup.json
├── src/
│   ├── main.tsx · App.tsx · styles/{tokens,app}.css
│   ├── lib/{supabaseClient,auth,apiClient,format,phone}.ts
│   ├── components/{ProtectedRoute,AdminLayout,Sidebar,SummaryCard,DataTable,IconButton,ConfirmDialog,StateView,PrivacyNotice}.tsx
│   └── pages/{Login,Dashboard,Campaigns,AiCaption,Leads,LeadDetail,PublicCampaign}Page.tsx
└── server/
    ├── .env.example · .env.test
    ├── src/{app,index,config}.js
    │   ├── middleware/{errorHandler,validate,auth,internalSecret}.js
    │   ├── schemas/{campaign,lead,ai,leadsQuery,internal}.js
    │   ├── services/{campaignService,leadService,phone,n8nService,aiService,leadsQueryService,dashboardService}.js
    │   └── routes/{campaigns,publicCampaign,publicLeads,ai,leads,dashboard,internal}.js
    └── test/{helpers,health,auth,campaigns,public-campaign,public-leads,ai,leads,dashboard,internal,security,integration-happy-path}.test.js
```

---

## 4. Peta File (implemented)

### Frontend (`src/`)

| File | Tujuan |
| --- | --- |
| `main.tsx` | Entry React; mount `App` |
| `App.tsx` | Routing (login, admin, public campaign) |
| `styles/tokens.css` | Design token (CSS variables) |
| `styles/app.css` | Tailwind import + base |
| `lib/supabaseClient.ts` | Klien Supabase (URL + anon key dari `VITE_*`) |
| `lib/auth.ts` | Bantuan session/admin (get session, signIn, signOut, role check) |
| `lib/apiClient.ts` | Fetch wrapper (attach JWT, parse error envelope) |
| `lib/format.ts` | Format price/currency/date |
| `lib/phone.ts` | Validasi/format phone (klien, non-otoritatif) |
| `components/ProtectedRoute.tsx` | Guard route admin |
| `components/AdminLayout.tsx` | Layout + Sidebar untuk halaman admin |
| `components/Sidebar.tsx` | Navigasi admin |
| `components/SummaryCard.tsx` | Kartu statistik dashboard |
| `components/DataTable.tsx` | Tabel data reusable |
| `components/IconButton.tsx` | Tombol ikon |
| `components/ConfirmDialog.tsx` | Dialog konfirmasi |
| `components/StateView.tsx` | Loading/empty/error states |
| `components/PrivacyNotice.tsx` | Teks privacy notice (D-20) |
| `pages/*Page.tsx` | Satu komponen per halaman |

### Backend (`server/src/`)

| File | Tujuan |
| --- | --- |
| `app.js` | Rakit Express app (middleware, routes, error handler) |
| `index.js` | Start server (listen) |
| `config.js` | Env loading + validasi (ESM via `import.meta.url`) |
| `middleware/errorHandler.js` | Error envelope + logging (tanpa PII/secret) |
| `middleware/validate.js` | Jalankan schema Zod |
| `middleware/auth.js` | Verifikasi JWT + cek `app_metadata.role === "admin"` (401/403) |
| `middleware/internalSecret.js` | Verifikasi `X-Internal-Secret` (timing-safe) |
| `schemas/*.js` | Zod schema per domain |
| `services/*.js` | Logic domain (campaign, lead, phone, n8n, AI, leads query, dashboard) |
| `routes/*.js` | Handler HTTP per resource |

---

## 5. Data Flow

### 5.1 Lead intake (publik)

```text
Public form
  → POST /api/public/campaigns/:slug/leads
  → Zod validasi
  → phone validasi (D-22)
  → insert (409 jika duplikat)
  → 201 { data: { id } }
  → webhook n8n (whitelist D-25, timeout)
  → n8n workflow (template statis)
  → callback internal (secret, idempoten)
  → update status
  → Dashboard / Leads
```

### 5.2 AI Caption (admin)

```text
AI Caption UI
  → POST /api/ai/generate-caption (requireAdmin)
  → muat campaign
  → DeepSeek
  → teks 3 bagian (editable)
  → Save = PATCH /api/campaigns/:id { generated_caption }
```

### 5.3 Autentikasi (admin)

```text
Login UI → Supabase Auth (signInWithPassword)
  → JWT disimpan klien Supabase (localStorage)
  → setiap request admin: Authorization Bearer <jwt>
  → Express verifikasi JWT + cek app_metadata.role === "admin"
```

---

## 6. Navigasi (Dashboard card)

| Kartu Dashboard | Tujuan |
| --- | --- |
| Total Leads | `/leads` |
| Active Campaigns | `/campaigns` |
| Processed | `/leads?status=processed` |
| Pending | `/leads?status=pending` |
| Recent lead (item) | `/leads/:id` |

---

## 7. Port & CORS (D-17)

| Layanan | URL |
| --- | --- |
| Vite dev | `http://localhost:5173` |
| Express API | `http://localhost:3001` |
| CORS allowlist | `http://localhost:5173` |

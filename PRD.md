# PRD — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Identitas, scope, fitur + halaman + UI states, navigasi card, privacy notice, aturan phone, acceptance criteria, non-goals.
> **Catatan:** Implementasi lokal MVP telah dibuat. Status implementasi dan verifikasi terkini merujuk `README.md` §8 dan `docs/project-tracking/TRACKER_ITEM.md`.

---

## 1. Identitas Proyek

- **Nama:** PropFlow — Property Lead Management & AI Marketing Automation System.
- **Target:** repositori proyek PropFlow.
- **Pengguna:** 1 admin (operator properti) + pengunjung publik (calon lead).
- **Bahasa UI:** English (D-16).

---

## 2. Fitur Inti (MVP / P0)

1. Admin login (Supabase Auth).
2. Kelola campaign (create/edit/deactivate + slug unik + auto-active).
3. AI caption (1 provider / 1 model).
4. Public campaign page.
5. Lead intake anti-duplikat.
6. 1 workflow n8n (draft follow-up, **TANPA pengiriman pesan**).
7. Internal callback.
8. Dashboard & leads.

---

## 3. Scope

### P0 (MVP)
React setup; admin login; dashboard; campaigns create/edit/deactivate + slug unik + auto-active; AI caption; public campaign page; public lead form; validasi backend (Zod); phone normalization; duplicate prevention (409); Supabase persistence (2 tabel); Express REST API; n8n webhook + draft follow-up; internal callback shared-secret; leads list + detail; 10 security test; 1 API integration happy path.

### P1 (tidak naik ke P0)
- PF-101 manual retry follow-up
- PF-102 rate limiting (public lead + AI)
- PF-103 honeypot
- PF-104 pagination
- PF-105 logging keamanan tanpa PII
- PF-106 polesan UI
- PF-107 perluasan test
- PF-108 perbaikan pencarian/filter lanjutan

### P2 (future)
- PF-201 pengiriman pesan aktual
- PF-202 social publishing
- PF-203 scheduling
- PF-204 AI qualification
- PF-205 RAG/multi-agent
- PF-206 outbox/durable retry
- PF-207 analytics
- PF-208 galeri multi-foto
- PF-209 payments/booking/maps
- PF-210 multi-tenancy
- PF-211 microservices/K8s/Redis/production hosting

---

## 4. Halaman & UI States

| Halaman | Auth | Tujuan |
| --- | --- | --- |
| Login | Publik | Sign in admin |
| Dashboard | Admin | Ringkasan + kartu statistik |
| Campaigns | Admin | List + create/edit/deactivate |
| AI Caption | Admin | Generate + edit caption |
| Leads | Admin | List + search/filter |
| Lead Detail | Admin | Detail lead + follow-up |
| Public Campaign | Publik | Landing per campaign + form lead (tanpa AdminLayout) |

### UI states
- Loading, empty, error, success (per halaman).
- StateView komponen untuk loading/empty/error.
- ConfirmDialog untuk aksi destruktif (deactivate/delete).

---

## 5. Navigasi Dashboard card

| Kartu | Tujuan |
| --- | --- |
| Total Leads | `/leads` |
| Active Campaigns | `/campaigns` |
| Processed | `/leads?status=processed` |
| Pending | `/leads?status=pending` |
| Recent lead | `/leads/:id` |

---

## 6. Public Campaign Page (Design Reference A)

- Full-screen photo, overlay gradient, panel translucent 85% + blur, rounded, mobile stacked.
- Menampilkan field publik: `slug, name, property_name, property_description, price, currency, location, image_url`.
- Form lead: Full Name (required) · Phone (required) · Email (optional) · Message (optional).
- Privacy notice (D-20) ditampilkan sebelum submit.

---

## 7. Privacy Notice (D-20)

Teks persis:
```text
By submitting this form, you agree that [Business Name] may contact you about this property using the contact details you provide.
```
`[Business Name]` diganti nama bisnis/campaign.

---

## 8. Aturan Phone (D-22)

- Digit-only, wajib diawali `62`, 8–15 digit.
- Tolak `+62` dan `0`-prefix.
- Tanpa konversi otomatis.
- Placeholder `6281234567890`.
- Backend otoritatif; invalid → HTTP 422.

---

## 9. Acceptance Criteria

1. Admin dapat login via Supabase Auth dan hanya role `admin` yang bisa akses halaman admin (401/403 benar).
2. Admin dapat create/edit/deactivate campaign; slug unik; auto-active saat create.
3. AI caption menghasilkan 3 bagian (Description/Marketing Caption/Hashtags) dan dapat diedit lalu disimpan.
4. Public campaign page menampilkan field publik saja; campaign nonaktif → 404.
5. Lead form publik menolak phone tidak valid (422), mendeteksi duplikat (409), dan menyimpan lead.
6. Webhook n8n menerima payload whitelist (tanpa phone/email), memicu draft follow-up, dan callback internal meng-update status secara idempoten.
7. Dashboard menampilkan total_leads, active_campaigns, processed_leads, pending_leads, recent_leads[5] dengan navigasi kartu yang benar.
8. Leads list mendukung search (name/phone/phone_normalized) + filter campaign_id/status + meta.campaign_options.
9. 10 security test + 1 API integration happy path lulus; verifikasi manual XSS + grep secret bersih.
10. Privacy notice tampil di public form; data lead tidak ke AI; phone/email tidak ke n8n.

---

## 10. Non-goals (MVP)

Pengiriman pesan aktual (WhatsApp/email), social publishing, scheduling, AI qualification, observability lanjutan, multi-tenant, production hosting.

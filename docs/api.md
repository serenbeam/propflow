# API — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Kontrak endpoint, auth, request/response, error envelope, pencarian, dan validasi phone. Merujuk `docs/database.md` (schema/phone) dan `docs/integrations.md` (webhook/callback).
> **Catatan:** Endpoint telah diimplementasikan dan diuji (`server/src/routes/`, `server/test/`); bukti verifikasi merujuk `docs/project-tracking/TRACKER_ITEM.md`.

---

## 1. Konvensi

- Base URL: `http://localhost:3001` (D-17).
- Auth admin: `Authorization: Bearer <jwt Supabase>`.
- Error envelope: `{ error: { code, message, fields? } }`.
- `app.disable('x-powered-by')`.
- Body limit: 16kb.

### Kode status

| Kode | Arti |
| --- | --- |
| 400 / 422 | Validasi gagal |
| 401 | Token/secret salah |
| 403 | Non-admin |
| 404 | Tidak ditemukan / campaign nonaktif |
| 409 | Duplikat / konflik status |
| 500 | Generik |

---

## 2. Endpoint

| Endpoint | Auth | Ringkasan |
| --- | --- | --- |
| `GET /api/health` | Publik | Smoke test; `200 { data: { status: "ok" } }` |
| `POST /api/campaigns` | Admin | Zod; slug unik; status active; 201 |
| `GET /api/campaigns` | Admin | Hanya campaign active |
| `GET /api/campaigns/:id` | Admin | Data form edit |
| `PATCH /api/campaigns/:id` | Admin | Edit atribut / deactivate / simpan `generated_caption`; slug tetap |
| `POST /api/ai/generate-caption` | Admin | `{campaign_id, key_information?}` → `{data:{caption}}` |
| `GET /api/leads` | Admin | `?search=&campaign_id=&status=` → `{data, meta:{campaign_options}}` |
| `GET /api/leads/:id` | Admin | Lead + campaign `{id,name,property_name,slug}` |
| `GET /api/dashboard` | Admin | Ringkasan dashboard |
| `GET /api/public/campaigns/:slug` | Publik | Hanya active; 404 selain itu; field publik saja |
| `POST /api/public/campaigns/:slug/leads` | Publik | Zod → phone D-22 → insert (409) → 201 → webhook |
| `POST /api/internal/followups/result` | Secret | Callback n8n (lihat `docs/integrations.md`) |

---

## 3. Campaigns (Admin)

### POST /api/campaigns
- Body: `name, property_name, property_description, price, currency, location, image_url`.
- Validasi Zod; `slug` dibuat unik (slugify name + suffix `-2,-3…`); `status` = `active`.
- Response: `201 { data: { campaign } }`.

### GET /api/campaigns
- Hanya campaign `active`.
- Response: `200 { data: [campaign] }`.

### GET /api/campaigns/:id
- Data form edit (termasuk `generated_caption`).

### PATCH /api/campaigns/:id
- Edit atribut / deactivate / simpan `generated_caption`.
- **Slug tetap** (tidak berubah saat edit nama, D-07).

---

## 4. AI Caption (Admin)

### POST /api/ai/generate-caption
- Body: `{ campaign_id, key_information? }`.
- `key_information` **tidak disimpan**.
- Response: `200 { data: { caption } }` (3 bagian: Description / Marketing Caption / Hashtags).
- Gagal (DeepSeek error/timeout): `502 { error: { code: "AI_GENERATION_FAILED" } }`.

### PATCH /api/campaigns/:id (simpan caption)
- Body: `{ generated_caption }` (D-18).

---

## 5. Leads (Admin)

### GET /api/leads
- Query: `search` (1–100, trim), `campaign_id` (uuid), `status` (`pending|processed|failed`).
- Response: `200 { data: [lead], meta: { campaign_options: [{ id, name, status }] } }` (D-11).

### GET /api/leads/:id
- Lead + campaign `{ id, name, property_name, slug }`.

### Field objek lead
`id, campaign_id, campaign_name, name, phone, email, message, follow_up_status, follow_up_message, created_at`.
- `phone_normalized` **TIDAK dikembalikan**.

### Pencarian
- Query terpisah `.ilike('name' | 'phone' | 'phone_normalized', pattern)`.
- Escape `\ % _`; trim 1–100; tolak karakter kontrol.
- Merge/dedupe/sort `created_at DESC`.
- **TANPA `.or()` interpolasi** (keamanan).

---

## 6. Dashboard (Admin)

### GET /api/dashboard
Response:
```json
{
  "data": {
    "total_leads": 0,
    "active_campaigns": 0,
    "processed_leads": 0,
    "pending_leads": 0,
    "recent_leads": []
  }
}
```
- `recent_leads` maksimal 5 item.

---

## 7. Public Campaign

### GET /api/public/campaigns/:slug
- Publik; hanya campaign `active`; `404` selain itu.
- Field publik (N-1, eksplisit): `slug, name, property_name, property_description, price, currency, location, image_url`.

### POST /api/public/campaigns/:slug/leads
- Body: `{ name, phone, email?, message? }`.
- Public form fields:
  - Full Name (required)
  - Phone (required, digit-only `62…`, placeholder `6281234567890`)
  - Email (optional)
  - Message (optional)
- Validasi Zod → phone D-22 (invalid → 422) → insert (duplikat → 409).
- Response sukses: `201 { data: { id } }`.
- Setelah insert: webhook n8n (whitelist D-25, timeout) — lihat `docs/integrations.md`.

---

## 8. Internal Callback

### POST /api/internal/followups/result
- Header: `X-Internal-Secret` (timing-safe SHA-256 digest).
- Kontrak lengkap (payload, state machine, idempotensi, replay) di `docs/integrations.md` §Callback.

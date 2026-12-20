# Security — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Kontrol keamanan P0/P1/non-goals, perbandingan Service Role vs RLS, session/admin, secret, privasi/retensi, dan daftar security test.
> **Catatan:** Kontrol keamanan telah diimplementasikan; status verifikasi terkini (termasuk bukti manual yang belum selesai) merujuk `README.md` §8 dan `docs/project-tracking/TRACKER_ITEM.md`.

---

## 1. Kontrol P0 (MVP)

1. **JWT Supabase diverifikasi tiap route admin** + cek `app_metadata.role`; 401 vs 403.
2. **Secret di `server/.env`** — Service Role Key, DeepSeek key, N8N_SHARED_SECRET; gitignored; `.env.example` tanpa nilai; tanpa prefix `VITE_` untuk secret. Untuk n8n, nilai secret dipasang sebagai credential terenkripsi (Header Auth `X-Internal-Secret`, credential `propflow-internal`) dan diimpor via CLI — lihat `README.md` §5.
3. **RLS deny-all + revoke** (D-24); Express tetap otorisasi utama; verifikasi RLS dengan anon/authenticated key.
4. **Zod backend semua input**; phone D-22 (422); URL https; email; uuid.
5. **Duplikat lead**: unique `leads_campaign_phone_unique` → kode `23505` + nama constraint → 409.
6. **Public endpoint hanya campaign active**.
7. **Callback internal** wajib secret timing-safe + payload valid + idempoten.
8. **Pencarian tanpa `.or()` interpolasi**.
9. **Tanpa `dangerouslySetInnerHTML`**; semua data tak tepercaya dirender teks.
10. **Body limit 16kb**; CORS allowlist; log tanpa PII/secret.
11. **10 security test minimum** + 1 API integration happy path + verifikasi manual XSS + grep secret.
12. **Privacy notice (D-20)** + retensi manual.

### Privacy notice (teks persis, D-20)

```text
By submitting this form, you agree that [Business Name] may contact you about this property using the contact details you provide.
```

- `[Business Name]` diganti nama bisnis/campaign.
- Data lead **tidak ke AI**; phone/email **tidak ke n8n** (D-25); retensi manual terdokumentasi.

---

## 2. Kontrol P1 (PF-102, PF-103, PF-105)

- PF-102: rate limiting (public lead + AI).
- PF-103: honeypot.
- PF-105: logging keamanan tanpa PII.

## 3. Non-goals (keamanan)

- Tidak ada pengiriman pesan aktual (WhatsApp/email).
- Tidak ada social publishing/scheduling.
- Tidak ada production hosting/deployment (D-27).

---

## 4. Service Role vs RLS

| Lapisan | Peran |
| --- | --- |
| Express + JWT + `app_metadata.role` | Otorisasi **utama** (401/403) |
| Service Role Key | Hanya di server, bypass RLS (akses DB) |
| RLS deny-all + revoke | **Defense in depth** (anon/authenticated ditolak) |

---

## 5. Session & Admin (D-05, D-06)

- Session: persistensi resmi Supabase client (localStorage).
- Admin: `app_metadata.role === "admin"` dari user hasil verifikasi token (bukan `body`/`user_metadata`).
- Mitigasi XSS: tanpa `innerHTML`/`dangerouslySetInnerHTML`, render teks, tanpa skrip pihak ketiga.

---

## 6. Secret & Environment

| Secret | Lokasi | Catatan |
| --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | `server/.env` | Dari `supabase status` |
| `AI_API_KEY` | `server/.env` | DeepSeek |
| `N8N_SHARED_SECRET` | `server/.env` + credential n8n terenkripsi (Header Auth, credential `propflow-internal`) | Timing-safe verify |
| `VITE_SUPABASE_ANON_KEY` | root `.env` | Bukan secret (anon key publik) |

- `.env` dan `.env.test` gitignored; `.env.example` **tanpa nilai**.
- Tidak ada secret berprefix `VITE_`.

---

## 7. Daftar 10 Security Test (minimum)

1. `GET /api/campaigns` tanpa header → 401.
2. Token rusak → 401.
3. Token non-admin → 403.
4. Akses `:id` tanpa/invalid → 401/403.
5. Payload invalid (phone `+62`/`0`, email salah, URL non-https) → 4xx/422.
6. Lead message `<script>` tampil sebagai teks (XSS).
7. Search `' OR 1=1--` / `%` / `_` / apostrof tidak mengubah perilaku.
8. Duplikat (variasi phone) → 409.
9. Verifikasi statis: migration memuat `ENABLE ROW LEVEL SECURITY` + `REVOKE ALL` dan `.env.example` tanpa secret (grep secret); bukti RLS live (anon/authenticated ditolak) tercatat pada E-01 di `docs/project-tracking/TRACKER_ITEM.md`.
10. Callback tanpa/secret salah → 401.

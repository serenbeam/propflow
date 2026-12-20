# Decisions — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Source of Truth untuk seluruh keputusan proyek. Dokumen lain merujuk keputusan di sini sebagai `D-xx`, `A-xx`, `C-x`, atau `N-x`.
> **Aturan:** Setiap perubahan keputusan dicatat di sini terlebih dahulu; dokumen lain hanya merujuk, tidak mendefinisikan ulang.

---

## 1. Kategori Status

| Kategori | Arti |
| --- | --- |
| `CONFIRMED` | Keputusan final, disetujui owner. Wajib diimplementasikan apa adanya. |
| `PROPOSED` | Default teknis yang berlaku saat eksekusi disetujui; dapat dibantah sebelum implementasi. |
| `OPEN` | Belum ada keputusan / menunggu input. |
| `ASUMSI` (`A-xx`) | Asumsi eksplisit yang dipakai karena informasi belum tersedia. |
| `KLARIFIKASI` (`C-x`) | Klarifikasi atas keputusan yang ada (non-blocking). |
| `NOTE` (`N-x`) | Catatan teknis non-blocking yang memengaruhi implementasi. |

---

## 2. Keputusan CONFIRMED

| ID | Keputusan | Rasional |
| --- | --- | --- |
| — | Identitas proyek, scope P0/P1/P2, stack inti, arsitektur modular monolith, 2 tabel, daftar halaman, 11 dokumen. | Hasil Analysis + Proposal Revisi 1/2 + Final Pre-Implementation Review, disetujui owner. |
| D-01 | **AI = DeepSeek `deepseek-chat`** (endpoint OpenAI-compatible); API key hanya di `server/.env`. | Satu provider / satu model sesuai MVP; endpoint kompatibel OpenAI menyederhanakan integrasi; key dijaga server-side. |
| D-02 | **UI/CSS = Tailwind v4** (tanpa component library). | Styling cepat, dependency minimal, design token dipetakan ke tema Tailwind. |
| D-05 | **Admin = `app_metadata.role = "admin"`**, dicek dari user hasil verifikasi token (bukan `body`/`user_metadata`). | Klaim server-side yang otoritatif; mencegah manipulasi klien. |
| D-06 | **Session = persistensi resmi Supabase client (localStorage)** + mitigasi XSS (tanpa `innerHTML`/`dangerouslySetInnerHTML`, render teks, tanpa skrip pihak ketiga). | Pakai SDK resmi; mitigasi XSS mengurangi risiko token dicuri. |
| D-08 | **`price NUMERIC(14,2)`** + **`currency TEXT NOT NULL DEFAULT 'IDR' CHECK (IDR,USD)`**. | Penyimpanan uang presisi; satu mata uang per campaign (A-03). |
| D-10 | **`GET /api/dashboard` dipertahankan**. | Endpoint ringkas khusus dashboard, memisahkan concern summary dari list leads. |
| D-11 | **`meta.campaign_options`** di response `GET /api/leads`. | Dropdown filter campaign butuh daftar campaign; tanpa request tambahan. |
| D-15 | Kolom tabel Campaigns: **Name, Property Name, Location, Price, Status, Actions**. | Konsistensi UI; mengikuti prioritas info campaign. |
| D-19 | **Rate limiting tetap P1 (PF-102)**; PF-029 TIDAK masuk P0. | Scope kontrol; rate limiter bukan blocking untuk MVP. |
| D-20 | **Privacy notice singkat + retensi manual terdokumentasi**. | Kepatuhan privasi minimum tanpa infrastruktur tambahan. |
| D-21 | **`image_url` NOT NULL + validasi `https:`**. | Menjamin gambar selalu tersedia dan aman (https only). |
| D-22 | **Phone: digit-only, wajib diawali `62`, 8–15 digit; tolak `+62` dan `0`-prefix; TANPA konversi otomatis; placeholder `6281234567890`; backend otoritatif, invalid → HTTP 422.** | Normalisasi eksplisit & deterministic; backend otoritatif agar aturan tunggal. Lihat C-2. |
| D-23 | **ID tracker `PF-001…` berurutan stabil**; kategori kolom terpisah; satu `TRACKER_ITEM.md`. | Stabilitas referensi antar-dokumen; satu sumber bukti. |
| D-25 | **Payload webhook n8n = data minimum; phone & email TIDAK dikirim ke n8n**. | Minimalisasi data (privacy by design); n8n tidak butuh PII untuk draft follow-up. |
| D-26 | **Supabase Local Stack (PostgreSQL lokal)** untuk development (bukan Supabase Cloud). | Development lokal, self-contained, tanpa dependensi cloud. |
| D-27 | **Production infrastructure NOT DECIDED** — tidak ada asumsi/deployment produksi. | Scope MVP lokal; hindari asumsi dini tentang hosting produksi. |

---

## 3. Keputusan PROPOSED (default teknis)

| ID | Keputusan | Rasional |
| --- | --- | --- |
| D-03 | **Testing: Vitest + supertest (backend)**; browser = verifikasi manual saja. | Unit/integrasi API terotomasi; tanpa browser automation di MVP. |
| D-04 | **Server: plain JS ESM** (tanpa build step). | Kurangi kompleksitas; Node menjalankan ESM langsung. |
| D-07 | **Slug: slugify name + suffix `-2,-3…`**; tetap saat edit nama. | URL unik & stabil; slug tidak berubah setelah dibuat. |
| D-09 | **`leads.message` nullable** (form opsional; UI `—`). | Message opsional; null dirender sebagai em-dash. |
| D-12 | **Klasifikasi hasil webhook:** 2xx→accepted(pending); ≥400→failed; timeout/network/3xx→pending. | n8n webhook "respond immediately"; status mengikuti hasil HTTP. |
| D-13 | **Kontrak callback internal** (header secret, payload, state machine, replay) — lihat `docs/integrations.md` §Callback. | Kontrak eksplisit agar idempoten & aman. |
| D-16 | **Bahasa UI English**. | Konsistensi UI; target pengguna internasional/sederhana. |
| D-17 | **Port Vite 5173, Express 3001**, CORS allowlist `http://localhost:5173`. | Port baku; allowlist ketat. |
| D-18 | **Simpan hasil AI via `PATCH /api/campaigns/:id { generated_caption }`**. | Endpoint tunggal untuk simpan caption hasil edit. |
| D-24 | **RLS enable tanpa policy + `REVOKE ALL ... FROM anon, authenticated`**. | Defense in depth; Express = otorisasi utama, RLS deny-all sebagai lapisan kedua. |

---

## 4. OPEN / Asumsi / Klarifikasi / Note

| ID | Kategori | Isi | Rasional |
| --- | --- | --- | --- |
| D-14 | OPEN | Referensi visual Login/Campaigns/AI/Leads/Dashboard belum tersedia. | Menunggu referensi visual owner; tidak memblokir (pakai A-02). |
| A-02 | ASUMSI | Lanjut dengan design token tekstual sampai referensi visual tersedia. | Design token tekstual cukup untuk mulai; tanpa klaim pixel-perfect. |
| A-03 | ASUMSI | Satu admin; satu mata uang per campaign; UI English. | Menyederhanakan MVP: satu admin, satu currency per campaign. |
| A-04 | ASUMSI | Workflow n8n = 1 template statis, tanpa AI di dalam n8n, tanpa pengiriman pesan. | n8n hanya draft; hindari AI/pengiriman di dalam n8n. |
| C-1 | KLARIFIKASI (non-blocking) | D-19 dibaca = rate limiting P1 (PF-102), PF-029 tidak ke P0. | Mempertegas D-19; PF-029 tetap nonaktif. |
| C-2 | KLARIFIKASI (CONFIRMED) | D-22 final: digit-only `62`, tolak `+62`/`0`, tanpa konversi, backend 422. | Mengunci aturan phone final D-22. |
| N-1 | NOTE (non-blocking) | `docs/api.md` tulis field response public campaign eksplisit. | Field publik eksplisit mencegah kebocoran field internal. |
| N-2 | NOTE (non-blocking) | Replay callback `failed` status sama = idempoten `200`; `error_code` informatif. | Idempotensi replay `failed` agar retry n8n aman. |

---

## 5. Sumber Kebenaran (Source of Truth Matrix)

| Jenis informasi | Pemilik tunggal | Dokumen lain |
| --- | --- | --- |
| Status keputusan | `docs/decisions.md` | Merujuk `D-xx` |
| Kontrak webhook/callback | `docs/integrations.md` | `docs/api.md` merujuk |
| Schema & aturan phone | `docs/database.md` | `docs/api.md` merujuk |
| Katalog env var | `README.md` + `.env.example` | `docs/security.md` mengklasifikasi secret |
| Acceptance criteria | `PRD.md` | `docs/project-tracking/TRACKER_ITEM.md` memuat bukti |

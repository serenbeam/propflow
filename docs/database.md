# Database — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Source of Truth untuk schema, constraint, index, RLS, dan aturan phone (D-22/C-2). `docs/api.md` merujuk ke sini.
> **Catatan:** Migration `supabase/migrations/0001_init.sql` telah dibuat dan diterapkan pada Supabase Local Stack (E-01; bukti di `docs/project-tracking/TRACKER_ITEM.md` §7).

---

## 1. Teknologi

- **Supabase Local Stack** (PostgreSQL lokal) untuk development (D-26).
- Production infrastructure **NOT DECIDED** (D-27).
- Migration: `supabase/migrations/0001_init.sql`, diterapkan via `supabase start` / `supabase db push`.
- Verifikasi RLS memakai **anon/authenticated key lokal** (dari `supabase status`), bukan hanya service role.

---

## 2. ERD

```text
campaigns 1 ──── n leads

campaigns (id) ← leads.campaign_id (FK, TANPA cascade)
```

---

## 3. Tabel `campaigns`

| Kolom | Tipe | Constraint |
| --- | --- | --- |
| `id` | UUID | PRIMARY KEY |
| `name` | TEXT | NOT NULL |
| `slug` | TEXT | NOT NULL, UNIQUE (`campaigns_slug_key`) |
| `property_name` | TEXT | NOT NULL |
| `property_description` | TEXT | NOT NULL |
| `price` | NUMERIC(14,2) | NOT NULL, CHECK (≥ 0) |
| `currency` | TEXT | NOT NULL, DEFAULT `'IDR'`, CHECK (IN `IDR`,`USD`) |
| `location` | TEXT | NOT NULL |
| `image_url` | TEXT | NOT NULL, CHECK (starts with `https:`) |
| `generated_caption` | TEXT | NULL |
| `status` | TEXT | NOT NULL, DEFAULT `'active'`, CHECK (IN `active`,`inactive`) |
| `created_at` | TIMESTAMPTZ | DEFAULT `now()` |

---

## 4. Tabel `leads`

| Kolom | Tipe | Constraint |
| --- | --- | --- |
| `id` | UUID | PRIMARY KEY |
| `campaign_id` | UUID | NOT NULL, FK → `campaigns(id)` **TANPA cascade** |
| `name` | TEXT | NOT NULL |
| `email` | TEXT | NULL |
| `phone` | TEXT | NOT NULL (input digit-only) |
| `phone_normalized` | TEXT | NOT NULL (= input digit `62…`) |
| `message` | TEXT | NULL |
| `follow_up_status` | TEXT | NOT NULL, DEFAULT `'pending'`, CHECK (IN `pending`,`processed`,`failed`) |
| `follow_up_message` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT `now()` |

**UNIQUE:** `leads_campaign_phone_unique (campaign_id, phone_normalized)` — kunci anti-duplikat.

---

## 5. Index

| Index | Tujuan |
| --- | --- |
| `leads(campaign_id)` | Filter per campaign |
| `leads(created_at DESC)` | Urutan list leads |
| `leads(follow_up_status)` | Filter status (processed/pending) |

---

## 6. RLS (D-24)

```sql
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads     ENABLE ROW LEVEL SECURITY;

-- Tanpa policy untuk anon/authenticated
REVOKE ALL ON TABLE campaigns FROM anon, authenticated;
REVOKE ALL ON TABLE leads     FROM anon, authenticated;
```

- **Express = otorisasi utama**; Service Role Key (bypass RLS) hanya di server.
- RLS deny-all + revoke = **defense in depth**.

---

## 7. Aturan Phone (D-22 / C-2)

- Input **digit-only**, regex `^62[0-9]{6,13}$` (8–15 digit, mulai `62`).
- Ditolak (→ **422**): `+62`, `0`-prefix, non-digit, panjang salah.
- **TANPA konversi otomatis.** Backend **otoritatif**.
- `phone_normalized` = input digit `62…` (tanpa perubahan).
- `phone_normalized` **TIDAK dikembalikan** dalam respons API.

---

## 8. Migration (implemented)

- File: `supabase/migrations/0001_init.sql` (tersedia; diterapkan pada E-01).
- Diterapkan via `supabase start` lalu `supabase db push` (E-01 selesai).
- Verifikasi RLS dengan anon/authenticated key lokal (dari `supabase status`), pastikan keduanya ditolak.

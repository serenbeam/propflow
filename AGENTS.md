# AGENTS.md — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Aturan operasi untuk AI agent/coding agent saat mengerjakan proyek ini.

---

## 1. Aturan Utama

1. **Jangan implementasi tanpa permission.** Setiap perubahan file (source, config, migration, workflow, dependency, Git, Docker/CLI, API eksternal) wajib menunggu persetujuan eksplisit owner.
2. **Status implementasi mengikuti tracker.** Implementasi lokal MVP telah dibuat; status/verifikasi terkini merujuk `README.md` §8 dan `docs/project-tracking/TRACKER_ITEM.md`. Setiap perubahan tetap memerlukan permission eksplisit owner.
3. **Satu sumber kebenaran per jenis informasi** (lihat `docs/decisions.md` §5):
   - Status keputusan → `docs/decisions.md`
   - Kontrak webhook/callback → `docs/integrations.md`
   - Schema & phone → `docs/database.md`
   - Katalog env → `README.md` + `.env.example`
   - Acceptance criteria → `PRD.md`
   - Bukti verifikasi → `docs/project-tracking/TRACKER_ITEM.md`
4. **Rujuk keputusan sebagai `D-xx`/`A-xx`/`C-x`/`N-x`**; jangan definisikan ulang.
5. **Jangan mengubah scope P0/P1/P2** tanpa update `docs/decisions.md` terlebih dahulu.

---

## 2. Larangan Pra-Permission

- ❌ Membuat/mengubah source code atau file implementasi.
- ❌ Menjalankan `npm install`, `supabase start/db push`, `docker run`, atau `git init`.
- ❌ Memanggil API eksternal (DeepSeek, Supabase Cloud, dll).
- ❌ Menambahkan secret/nilai env nyata ke file apa pun.

---

## 3. Alur Kerja yang Benar

1. Baca `README.md` + `PRD.md` + dokumen `docs/` yang relevan.
2. Verifikasi environment (read-only): `node -v`, `npm -v`, `docker --version`, `supabase --version`.
3. Tampilkan permission gate yang sesuai sebelum eksekusi.
4. Setelah disetujui, kerjakan sesuai `docs/project-tracking/TRACKER_ITEM.md` (urutan PF-001…).
5. Catat bukti verifikasi di `TRACKER_ITEM.md`.
6. Jaga konsistensi cross-reference antar dokumen.

---

## 4. Konvensi Teknis

- UI English (D-16); dokumentasi boleh bilingual (ID/EN) dengan istilah teknis English.
- Server: plain JS ESM (D-04); frontend: React + Vite + TS + Tailwind v4 (D-02).
- Port: Vite 5173, Express 3001 (D-17).
- Testing: Vitest + supertest (backend); browser = verifikasi manual (D-03).

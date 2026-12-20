# Design References — PropFlow

> **Status dokumen:** RESMI (bagian dari 11 dokumen).
> **Peran:** Design token, mapping layar→referensi, dan status referensi visual (D-14).

---

## 1. Design Tokens (A-02)

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| Navy | (CSS var) | Sidebar / warna utama |
| Teal | (CSS var) | Aksen / CTA |
| Gray-50 / Gray-100 | (CSS var) | Background halus |
| White | (CSS var) | Surface |
| Radius | (CSS var) | Sudut elemen |
| Spacing | (CSS var) | Jarak antar elemen |

- Disimpan sebagai **CSS variables** di `src/styles/tokens.css` + mapping Tailwind v4.
- Dipakai sampai referensi visual tersedia (A-02).

---

## 2. Mapping Layar → Referensi

| Layar | Referensi | Status |
| --- | --- | --- |
| Public Campaign Page | Design Reference A (deskripsi tekstual) | ✅ Tersedia |
| Login | — | ❌ Missing (D-14) |
| Campaigns | — | ❌ Missing (D-14) |
| AI Caption | — | ❌ Missing (D-14) |
| Leads | — | ❌ Missing (D-14) |
| Dashboard | — | ❌ Missing (D-14) |

---

## 3. Design Reference A — Public Campaign Page (deskripsi tekstual)

- Full-screen photo (property image).
- Overlay gradient (gelap di bawah untuk kontras teks).
- Panel translucent 85% + blur, rounded.
- Mobile: stacked (panel di bawah foto).
- Form lead + privacy notice di dalam panel.

---

## 4. Catatan (D-14 / A-02)

- Mockup Login/Campaigns/AI Caption/Leads/Dashboard **belum tersedia**.
- Implementasi memakai design token tekstual, **tanpa klaim pixel-perfect**.
- Setelah referensi visual tersedia, dokumen ini diperbarui.
